import { Color, DoubleSide, DynamicDrawUsage, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshLambertMaterial, Quaternion, Vector3, type Camera } from 'three'; // prettier-ignore
import type { Quality } from '../../client/settings';
import { FINDS, PIT_STATES } from '../../data/dig';
import { Solid } from '../../street/solid';
import { IN_FAR, type ModelBuilder } from '../assets/builder';
import { Bunch, solidGeometry } from './bunch';
import { Clods } from './clods';
import type { FindKind, FindPost, FindShow } from './find';
import { lumpSoup, type Lump } from './lump';
import { warmed } from './lamplight';
import { beam, cellsOf, DEEPEST, EARTH, floorAt, RIM, sheet, type P } from './pit';
import { before } from './stand';
import { BITES, CAR, CORNERS, glowSoup, LAMPS_AT, lumpsOf, sandwich, STOP_AT, stopSoup, TRAM_HALF, tramSolid, tramSoup, LUNCH_AT, umbrella } from './tramShape'; // prettier-ignore

/**
 * The 8:14 as it stands in the pit (docs/plans/the-dig.md): sunk nearly a metre until the last state, where it is wound up
 * on to its rails one corner at a time; then it can be rocked, and umbrellas fall out of the back.
 */

/** Where its coupling is on the lot, and how deep it has sunk (m). */
const AT = { x: 2, z: 10.5 };
const SUNK = 0.9;
const COST: Record<
  Quality,
  { near: number; clods: number; umbrellas: number; shadows: boolean; coarse: boolean }
> = {
  phone: { near: 70, clods: 60, umbrellas: 10, shadows: false, coarse: true },
  low: { near: 70, clods: 60, umbrellas: 10, shadows: false, coarse: true },
  medium: { near: 170, clods: 110, umbrellas: 18, shadows: true, coarse: false },
  high: { near: 260, clods: 160, umbrellas: 26, shadows: true, coarse: false },
};

/** It rolls to and fro: so quick (radians a second), dying down so fast (a second), and a push gives it so much (m/s). */
const ROCK = { quick: 2.5, dies: 0.3, push: 0.62 };
/** As far as one alone can rock it, and two at its two ends (m); and from how far on something falls out. */
const FAR = { alone: 0.32, two: 0.72, drops: 0.42 };
/** Both ends have been pushed within so long (s): that is two at it. */
const TOGETHER = 4;

const COLOURS = ['#e2452c', '#2f7fc1', '#f3c62f', '#3f9a56', '#8a5bb5', '#f08a2c', '#e07b9a', '#3aa6a0'].map(
  (c) => new Color(c),
);

/** An umbrella that has fallen out. In the lot's metres. */
interface Fallen {
  p: Vector3;
  v: Vector3;
  open: number;
  /** Lies there: how it is turned. */
  lies: Quaternion | null;
  spin: number;
  size: number;
}

export class TramShow implements FindShow {
  readonly group = new Group();
  readonly clods: Clods;
  shifted = true;
  solid: Solid | null = null;
  /** So many have fallen out since somebody came down, and whether two are at it. */
  fallen = 0;
  /** Bites out of the driver's sandwich: one is his. */
  bites = 1;

  /** Everything that rises and rocks: its rails are at 0. */
  private readonly body = new Group();
  private readonly fine: Mesh;
  private readonly plain: Mesh;
  private readonly glow: Mesh;
  private readonly lunch: Mesh | null = null;
  private readonly crusts: Bunch;
  private readonly lumps: readonly Lump[];
  private readonly bare: boolean[];
  private readonly stop: { fine: Mesh; plain: Mesh } | null = null;
  private readonly umbrellas: InstancedMesh | null = null;
  private readonly rain: Fallen[] = [];
  private readonly material = new MeshLambertMaterial({ vertexColors: true });
  private readonly shine = new MeshBasicMaterial({ vertexColors: true });
  private readonly cloth = new MeshLambertMaterial({ vertexColors: true, side: DoubleSide });
  /** How far each corner is up (0 to 1), how fast it goes, and how far somebody has wound it. */
  private readonly up = CORNERS.map(() => ({ at: 0, v: 0, wound: 0 }));
  /** How far a piece's rope has been wound (0 to 1): its earth comes loose. */
  private readonly pull = new Map<number, number>();
  private readonly rock = { x: 0, v: 0, a: 0 };
  private readonly pushed = [-Infinity, -Infinity];
  private side = 0;
  private free: number;
  private clock = 0;
  private who = false;
  private readonly near: number;
  private readonly eye = new Vector3();
  private falling: { lump: number; at: number }[] = [];

  constructor(
    readonly state: number,
    free: number,
    quality: Quality,
  ) {
    const cost = COST[quality];
    this.near = cost.near;
    this.free = free;
    const seen = Math.min(state, PIT_STATES);
    this.fine = new Mesh(solidGeometry(tramSoup(true, seen)), this.material);
    this.plain = new Mesh(solidGeometry(tramSoup(false, seen, cost.coarse)), this.material);
    this.glow = new Mesh(solidGeometry(glowSoup(seen, false)), this.shine);
    this.fine.name = 'dig-tram';
    this.lumps = lumpsOf(state);
    this.bare = this.lumps.map((l) => (free & (1 << l.piece)) !== 0);
    this.crusts = new Bunch(this.lumps.map((l) => lumpSoup(l, cost.coarse)), this.material, 'dig-tram-earth'); // prettier-ignore
    this.body.add(this.fine, this.plain, this.glow, this.crusts.mesh);
    this.body.position.set(AT.x, 0, AT.z);
    this.group.add(this.body);
    this.clods = new Clods(cost.clods, (x, z) => floorAt(state, x, z, 'tram') ?? RIM);
    this.group.add(this.clods.mesh);
    if (state >= PIT_STATES) {
      this.lunch = new Mesh(solidGeometry(sandwich(1)), this.material);
      this.lunch.scale.setScalar(1.5);
      this.lunch.position.set(LUNCH_AT[0] + 0.02, LUNCH_AT[1] + 0.01, LUNCH_AT[2]);
      this.body.add(this.lunch);
      const floor = cellsOf(state, 'tram')[2]!;
      const [x0, x1] = [floor.x0 + 0.1, floor.x1 - 0.1];
      const [near, far] = [true, false].map(
        (f) => new Mesh(solidGeometry(stopSoup(x0, x1, f)), this.material),
      );
      this.stop = { fine: near!, plain: far! };
      for (const m of [near!, far!]) {
        m.position.set(0, DEEPEST, AT.z);
        this.group.add(m);
      }
      this.umbrellas = new InstancedMesh(solidGeometry(umbrella()), this.cloth, cost.umbrellas);
      this.umbrellas.instanceMatrix.setUsage(DynamicDrawUsage);
      this.umbrellas.count = 0;
      this.umbrellas.frustumCulled = false;
      for (let k = 0; k < cost.umbrellas; k++) this.umbrellas.setColorAt(k, COLOURS[k % COLOURS.length]!);
      this.group.add(this.umbrellas);
    }
    this.group.traverse((o) => {
      if (!(o instanceof Mesh) || o === this.glow) return;
      o.castShadow = cost.shadows;
      o.receiveShadow = true;
    });
    this.up.forEach((c, k) => {
      if (state > PIT_STATES || (state === PIT_STATES && free & (1 << k))) c.at = 1;
    });
    this.lumps.forEach((_, k) => this.lay(k));
    this.stand();
    this.settle();
    this.size(1e9);
  }

  /** All of it is out, and on its rails: one may step on to it, and push. */
  get ready(): boolean {
    return this.state > PIT_STATES || (this.state === PIT_STATES && this.free === (1 << CORNERS.length) - 1);
  }

  get triangles(): number {
    let n = this.crusts.triangles;
    this.group.traverse((o) => {
      if (!(o instanceof Mesh) || !o.visible || o === this.crusts.mesh || o === this.clods.mesh) return;
      const many = o instanceof InstancedMesh ? o.count : 1;
      n += (o.geometry.getAttribute('position').count / 3) * many;
    });
    return n;
  }

  /** What is solid of it as it stands now. */
  private stand(): void {
    const soup = tramSolid(this.ready);
    const y = this.ready ? 0 : -SUNK;
    const pos = soup.pos.map((v, k) => v + [AT.x, y, AT.z][k % 3]!);
    this.solid = new Solid(pos, { top: 5 });
    this.shifted = true;
  }

  posts(): readonly FindPost[] {
    const out: FindPost[] = LAMPS_AT.map((x) => ({
      ...{ x: AT.x + x, z: AT.z, r: 0.4 },
      ...{ y0: DEEPEST, y1: DEEPEST + 4.3 - (this.ready ? 0 : SUNK) },
    }));
    if (this.state >= PIT_STATES)
      for (const [u, r] of [
        [0, 0.2],
        [1.4, 0.4],
        [2.3, 0.4],
        [3.2, 0.35],
      ] as const)
        // prettier-ignore
        out.push({ x: STOP_AT.x + u, z: AT.z + STOP_AT.z, r, y0: DEEPEST, y1: DEEPEST + (u ? 0.9 : 2.7) });
    return out;
  }
  places(): readonly { x: number; z: number; yaw: number }[] {
    return [-CAR.off, CAR.off].map((x) => ({ x: AT.x + x + this.rock.x, z: AT.z, yaw: 0 }));
  }

  set(free: number): void {
    const fresh = free & ~this.free;
    this.free = free;
    if (!fresh) return;
    this.lumps.forEach((l, k) => {
      if (fresh & (1 << l.piece) && !this.bare[k])
        this.falling.push({ lump: k, at: this.clock + (k % 2) * 0.12 });
    });
    for (let k = 0; k < 32; k++) if (fresh & (1 << k)) this.pull.delete(k);
    if (this.ready) this.stand();
  }

  /** Somebody winds: the rope of this piece is so far in (0 to 1; 0: they have let go). */
  wind(piece: number, share: number): void {
    if (share > 0) this.pull.set(piece, share);
    else this.pull.delete(piece);
    this.lumps.forEach((l, k) => {
      if (l.piece === piece) this.lay(k);
    });
  }

  /** The middle of a piece as it is now, in the lot's metres: where the rope is tied. */
  hook(piece: number): Vector3 | null {
    const mine = this.lumps.filter((l) => l.piece === piece && (this.state !== 3 || l.at[2] < 0));
    if (!mine.length) return null;
    const p = new Vector3();
    for (const l of mine) p.add(new Vector3(...l.at));
    p.divideScalar(mine.length);
    if (this.state === 2) p.y += 0.2;
    this.body.updateMatrix();
    return p.applyMatrix4(this.body.matrix);
  }

  private lay(k: number): void {
    const l = this.lumps[k]!;
    if (this.bare[k]) return this.crusts.put(k, null);
    const w = this.pull.get(l.piece) ?? 0;
    // It strains and comes loose: up, and a little toward whoever winds.
    const shake = w > 0 ? Math.sin(this.clock * 43 + k) * 0.016 * (0.3 + w) : 0;
    const loose = this.state < PIT_STATES ? w * w : 0;
    this.crusts.put(k, {
      x: l.at[0] + shake,
      z: l.at[2] + (l.at[2] ? Math.sign(l.at[2]) * loose * 0.22 : 0) - shake,
      y: l.at[1] + loose * 0.26 - DEEPEST,
      yaw: shake * 2,
    });
  }

  /** A lump comes down: where it was there are clods. */
  private fall(k: number): void {
    if (this.bare[k]) return;
    this.bare[k] = true;
    this.lay(k);
    const l = this.lumps[k]!;
    const r = Math.random;
    this.body.updateMatrix();
    const n = l.half[0] > 1 ? 16 : 11;
    for (let i = 0; i < n; i++) {
      const p = new Vector3(
        l.at[0] + (r() * 2 - 1) * l.half[0] * 0.9,
        l.at[1] + (r() * 2 - 1) * l.half[1] * 0.8,
        l.at[2] + (r() * 2 - 1) * l.half[2],
      );
      const out = Math.sign(p.z || r() - 0.5);
      p.applyMatrix4(this.body.matrix);
      this.clods.drop(
        p.x,
        p.y,
        p.z,
        (r() - 0.5) * 1.6,
        0.5 + r() * 1.6,
        out * (0.6 + r() * 1.5),
        0.09 + r() * 0.16,
      );
    }
  }

  /** Somebody at one of its ends gives it a push (−1: the driver's, 1: the other), along the rails and away from them. */
  push(end: -1 | 1): void {
    if (!this.ready) return;
    this.pushed[end < 0 ? 0 : 1] = this.clock;
    // (It is always worth something: against its swing it is only worth less.)
    const with_ = this.rock.v * -end >= -0.05 ? 1 : 0.35;
    this.rock.v += -end * ROCK.push * with_;
  }
  /** Two are at it, one at each end. */
  get together(): boolean {
    return this.pushed.every((t) => this.clock - t < TOGETHER);
  }

  bite(): void {
    if (!this.lunch) return;
    // (With nothing but the crust left, there is another in the tin.)
    this.bites = this.bites >= BITES - 1 ? 1 : this.bites + 1;
    this.lunch.geometry.dispose();
    this.lunch.geometry = solidGeometry(sandwich(this.bites));
  }

  /** Something falls out of the back. */
  private drop(): void {
    const mesh = this.umbrellas;
    if (!mesh) return;
    const r = Math.random;
    this.fallen++;
    if (this.rain.length >= mesh.instanceMatrix.count) this.rain.shift();
    this.rain.push({
      p: new Vector3(AT.x + TRAM_HALF - 1 + this.rock.x, DEEPEST + 0.9, AT.z - 0.5 + (r() - 0.5) * 0.5),
      v: new Vector3(1 + r() * 1.6, 3.4 + r() * 1.2, -1.9 + r() * 2.2),
      ...{ open: 0.12, lies: null, spin: r() * 6 },
      // (One in seven is somebody's very small one.)
      size: this.fallen % 7 === 0 ? 0.42 : 0.95 + r() * 0.25,
    });
  }

  update(dt: number, camera: Camera): void {
    this.clock += dt;
    if (this.falling.length) {
      const due = this.falling.filter((f) => f.at <= this.clock);
      this.falling = this.falling.filter((f) => f.at > this.clock);
      for (const f of due) this.fall(f.lump);
    }
    if (this.pull.size) this.lumps.forEach((l, k) => this.pull.has(l.piece) && this.lay(k));
    this.rise(dt);
    this.sway(dt);
    this.settle();
    this.blow(dt);
    this.clods.update(dt);
    this.crusts.send();
    camera.getWorldPosition(this.eye);
    this.size(this.eye.distanceTo(this.group.getWorldPosition(new Vector3())));
  }

  /** The corners go up as they are wound, and with a bounce as they are there. */
  private rise(dt: number): void {
    if (this.state !== PIT_STATES) return;
    const step = Math.min(dt, 0.05);
    this.up.forEach((c, k) => {
      const to = this.free & (1 << k) ? 1 : (this.pull.get(k) ?? 0) * 0.86;
      c.v += ((to - c.at) * 90 - c.v * 11) * step;
      c.at += c.v * step;
    });
  }

  private sway(dt: number): void {
    const { rock } = this;
    if (!rock.x && !rock.v) return;
    const step = Math.min(dt, 0.05);
    const was = rock.v;
    const most = this.together ? FAR.two : FAR.alone;
    rock.a = -rock.x * ROCK.quick ** 2 - rock.v * ROCK.dies;
    rock.v += rock.a * step;
    // (What is too much for one goes into the springs.)
    const top = most * ROCK.quick;
    if (Math.abs(rock.v) > top) rock.v = Math.sign(rock.v) * top;
    rock.x += rock.v * step;
    // At the end of a good swing the back door flies open; and one who keeps at it alone gets one now and then.
    if (was > 0 && rock.v <= 0) {
      const good = rock.x > FAR.drops;
      if (good || (rock.x > FAR.alone * 0.8 && ++this.side % 4 === 0)) this.drop();
    }
    if (Math.abs(rock.x) < 0.003 && Math.abs(rock.v) < 0.01) rock.x = rock.v = rock.a = 0;
  }

  /** Where the corners and the rocking have it. */
  private settle(): void {
    const { up, rock, body } = this;
    const mean = (f: (u: number, v: number) => boolean) => {
      const l = up.filter((_, k) => f(CORNERS[k]![0], CORNERS[k]![1]));
      return l.reduce((n, c) => n + c.at, 0) / l.length;
    };
    const pitch = (mean((u) => u > 0) - mean((u) => u < 0)) * SUNK;
    const roll = (mean((_, v) => v < 0) - mean((_, v) => v > 0)) * SUNK;
    body.position.set(AT.x + rock.x, DEEPEST - SUNK + SUNK * mean(() => true), AT.z);
    body.rotation.set(
      Math.max(-0.17, Math.min(0.17, roll / 2.4)),
      0,
      pitch / (TRAM_HALF * 1.5) + Math.max(-0.02, Math.min(0.02, rock.a * 0.004)),
    );
  }

  /** The umbrellas that have fallen: they open, sail down, and lie about. */
  private blow(dt: number): void {
    const { rain, umbrellas: mesh } = this;
    if (!mesh || !rain.length) return;
    const step = Math.min(dt, 0.05);
    const [m, q, s] = [new Matrix4(), new Quaternion(), new Vector3()];
    const up = new Vector3(0, 1, 0);
    rain.forEach((u, k) => {
      if (!u.lies) {
        u.open = Math.min(1, u.open + step * 2.6);
        u.spin += step * 1.4;
        u.v.y = u.v.y > 0 ? u.v.y - 9 * step : Math.max(-0.95, u.v.y - 3.4 * step);
        u.v.x *= 1 - step * 0.9;
        u.v.z *= 1 - step * 0.7;
        u.p.addScaledVector(u.v, step);
        u.p.x += Math.sin(this.clock * 2.1 + k) * 0.35 * step;
        const low = floorAt(this.state, u.p.x, u.p.z, 'tram') ?? RIM;
        if (u.p.y < low + 0.1 && u.v.y < 0) {
          // On its rim and its handle, whichever way it was going.
          const a = u.spin;
          u.lies = new Quaternion().setFromAxisAngle(new Vector3(Math.cos(a), 0, Math.sin(a)), 1.98);
          u.p.y = low + 0.52 * u.size;
        }
      }
      q.setFromAxisAngle(up, u.spin);
      if (u.lies) q.copy(u.lies);
      else
        q.multiply(
          new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), Math.sin(this.clock * 1.9 + k) * 0.3),
        );
      mesh.setMatrixAt(k, m.compose(u.p, q, s.set(u.open, 1, u.open).multiplyScalar(u.size)));
    });
    mesh.count = rain.length;
    mesh.instanceMatrix.needsUpdate = true;
  }

  private size(off: number): void {
    const close = this.who || off < this.near;
    this.fine.visible = close;
    this.plain.visible = !close;
    this.glow.visible = close && (this.ready || !this.lumps.some((l, k) => this.state === 1 && l.piece === 1 && !this.bare[k])); // prettier-ignore
    if (this.lunch) this.lunch.visible = close;
    if (this.stop) {
      this.stop.fine.visible = close;
      this.stop.plain.visible = !close;
    }
  }

  lookFrom(at: { x: number; z: number } | null): void {
    this.who = !!at;
    // (Whoever has gone leaves it as it was: the lunch is whole again but for his bite, and the umbrellas are put away.)
    if (at || (!this.rain.length && this.bites === 1)) return;
    this.rain.length = this.fallen = 0;
    if (this.umbrellas) this.umbrellas.count = 0;
    this.bites = BITES;
    this.bite();
  }

  lit(on: number): void {
    warmed(this.material.color, on);
    this.cloth.color.copy(this.material.color);
  }

  dispose(): void {
    this.group.traverse((o) => o instanceof Mesh && (o.geometry as { dispose(): void }).dispose());
    this.umbrellas?.dispose();
    this.clods.dispose();
    for (const m of [this.material, this.shine, this.cloth]) m.dispose();
    this.group.removeFromParent();
  }
}

/** Its hall is a tram as big as a house (`recipes/digtram.ts`): hoops for its roof, and a wheel that has come already. */
function bones(b: ModelBuilder): void {
  const [x0, x1, z0, z1] = [-15, 15, -5, 7];
  const hoop: readonly (readonly [number, number])[] = [[z0, 0], [z0, 7.6], [z0 + 1.4, 9], [0.99, 9.9], [1.01, 9.9], [z1 - 1.4, 9], [z1, 7.6], [z1, 0]]; // prettier-ignore
  const xs = [0, 1, 2, 3, 4, 5].map((k) => x0 + ((x1 - x0) * k) / 5);
  b.detail(IN_FAR, () => {
    for (const x of xs)
      for (let k = 0; k + 1 < hoop.length; k++) {
        const [p, q] = [hoop[k]!, hoop[k + 1]!];
        const foot = (y: number, z: number) => (y ? y : (floorAt(PIT_STATES, x, z, 'tram') ?? RIM));
        beam(b, [x, foot(p[1], p[0]), p[0]], [x, foot(q[1], q[0]), q[0]], 0.14, EARTH.pole);
      }
    for (const k of [1, 2, 3, 5, 6])
      for (let i = 0; i + 1 < xs.length; i++)
        beam(b, [xs[i]!, hoop[k]![1], hoop[k]![0]], [xs[i + 1]!, hoop[k]![1], hoop[k]![0]], 0.1, EARTH.plank);
    // A round lamp frame at one end, for whoever wonders what it will be.
    const ring = (k: number): P => [x0 - 0.6, 11.4 + Math.sin((k * Math.PI) / 5) * 1.3, 1 + Math.cos((k * Math.PI) / 5) * 1.3]; // prettier-ignore
    for (let k = 0; k < 10; k++) beam(b, ring(k), ring(k + 1), 0.12, EARTH.yellow);
    beam(b, [x0 - 0.6, 9, 1], ring(8), 0.1, EARTH.pole);
  });
  for (const [i, k] of [[0, 1], [1, 1], [0, 2], [4, 5], [3, 5]] as const) // prettier-ignore
    sheet(b, [[xs[i]!, hoop[k]![1], hoop[k]![0]], [xs[i + 1]!, hoop[k]![1], hoop[k]![0]], [xs[i + 1]!, hoop[k + 1]![1], hoop[k + 1]![0]], [xs[i]!, hoop[k + 1]![1], hoop[k + 1]![0]]], EARTH.green); // prettier-ignore
}

/** Where a piece is on the lot, and which side of it one stands on (1: away from the road). */
function pieceAt(state: number, piece: number): { x: number; z: number; side: 1 | -1 } {
  if (state === 1) return { x: AT.x + LAMPS_AT[piece]!, z: AT.z, side: 1 };
  if (state < PIT_STATES) return { x: AT.x + [-8.7, -3.35, 3.35, 8.7][piece]!, z: AT.z - 1.5, side: -1 };
  const [u, v] = CORNERS[piece]!;
  return { x: AT.x + u * 6, z: AT.z + v * 1.8, side: v };
}

export const tram: FindKind = {
  show: (state, free, quality) => new TramShow(state, free, quality),
  dugAt(state, piece) {
    if (state > PIT_STATES || piece >= FINDS.tram.pieces[state - 1]!) return null;
    return { ...pieceAt(state, piece), size: 1, wall: true };
  },
  standBy(state, piece) {
    if (piece === null) {
      // With all of it out they stand a bit back, at the driver's end.
      if (state >= PIT_STATES) return [-13.4, 2.6, 0.75];
      piece = 0;
    }
    const o = pieceAt(state, piece);
    return before({ ...o, size: 1 }, o.side * (Math.PI / 2), state, 2.7, 'tram');
  },
  near: 4.2,
  bones,
};
