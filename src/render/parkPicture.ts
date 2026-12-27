import { Group, Mesh, type Material } from 'three';
import type { Quality } from '../client/settings';
import type { ClientWorld } from '../client/world';
import { ParkModels, standsOver, type Wanted } from '../client/parkModels';
import { COASTER_LOOKS } from '../models/park/looks';
import {
  boxOf,
  coasterOf,
  fineOf,
  frameOf,
  gateOf,
  passageOf,
  rectOf,
  siteOf,
  toPark,
  toWorld,
  type ParkFrame,
  type ParkThing,
} from '../sim/park/plan';
import { hourOfDay } from '../sim/time';
import type { ModelData } from './assets/builder';
import type { LifeFrame } from './life';
import { LodChunks, View, type ChunkItem, type LodMaterials, type LodRange } from './lodChunks';
import { Arrays, appendModel } from './modelMerge';
import { ParkChalk } from './parkChalk';
import { ParkFolk } from './parkFolk';
import { ParkGround, ParkMarks } from './parkGround';
import { ParkSign } from './parkSign';
import { byLamps, flashed, ParkTrain, WAIT } from './parkTrain';
import type { WeatherUniforms } from './weather';

/** What the park may cost: guests on its paths, and how far off its trains and its people are still drawn (m). */
export const PARK_QUALITY: Record<Quality, { folk: number; near: number; trains: number }> = {
  high: { folk: 220, near: 700, trains: 2600 },
  medium: { folk: 150, near: 550, trains: 1800 },
  low: { folk: 60, near: 400, trains: 1200 },
  phone: { folk: 90, near: 450, trains: 1400 },
};
/** Chunks no smaller than a park: a handful of draws for all of it. */
const CHUNKS: [number, number, number, number] = [512, 192, 256, 1024];
/** A train nearer than this has arms, faces and lamps (m). */
const CLOSE = 260;

export interface ParkStats {
  things: number;
  /** Still being made. */
  waiting: boolean;
  trains: number;
  folk: number;
  riding: number;
  ms: number;
}

/** A thing of the park's where it stands, and how far it reaches from its middle (m). */
export interface ParkStood {
  gate: boolean;
  model: ModelData;
  x: number;
  y: number;
  z: number;
  yaw: number;
  reach: number;
}

/** Something about to be put down, or on its way elsewhere: drawn where it would stand. */
export type InHand = Wanted & Pick<ParkThing, 'u' | 'v' | 'turn'>;

const yawOf = (f: ParkFrame, t: Pick<ParkThing, 'turn'>) => -f.angle - (t.turn * Math.PI) / 2;

interface Running {
  key: string;
  node: Group;
  near: ParkTrain | null;
  far: ParkTrain | null;
}

/**
 * The theme park as it is drawn (docs/plans/theme-park.md): its rides, stalls and coasters as any building is, near, far
 * and on the skyline; the trains on the coasters; its paths, its fence and its guests. A part that comes with the first
 * park (`src/late/park.ts`).
 */
export class ParkPicture {
  readonly group = new Group();
  readonly models = new ParkModels();
  readonly marks: ParkMarks;
  readonly chalk: ParkChalk;
  /** The way to the rides, for whoever is down there. */
  private readonly sign: ParkSign;
  /** The coaster the player is on, whose own train is away meanwhile. */
  ridden: number | null = null;
  /** Those that friends ride: their trains are drawn with them. */
  busy: ReadonlySet<number> = new Set();
  /** What its trains go by (s), if that is not this page's own time. */
  clock: (() => number) | null = null;
  stats: ParkStats = { things: 0, waiting: false, trains: 0, folk: 0, riding: 0, ms: 0 };
  private readonly chunks: LodChunks;
  private readonly ground: ParkGround;
  private folk: ParkFolk;
  private trains = new Map<number, Running>();
  /** What each thing was last drawn as and where, and its rows in the table of what turns. */
  private drawn = new Map<number, string>();
  private rows = new Map<number, number>();
  private view = new View();
  private version = -1;
  private land = '';
  private last = 0;
  private cost = PARK_QUALITY.high;

  constructor(
    private readonly world: ClientWorld,
    private readonly materials: LodMaterials,
    private readonly range: () => LodRange,
    weather: WeatherUniforms,
  ) {
    this.chunks = new LodChunks('park', CHUNKS, materials, (id) => this.item(id), Infinity);
    this.ground = new ParkGround(world, weather);
    this.marks = new ParkMarks(world);
    this.chalk = new ParkChalk(world);
    this.folk = new ParkFolk(world, this.cost.folk);
    this.group.add(this.chunks.group, this.ground.group, this.folk.crowd.group, this.marks.group);
    this.sign = new ParkSign(world);
    this.group.add(this.chalk.group, this.sign.group);
    this.models.onCame = () => {
      this.version = -1;
      if (this.held && !this.rough) this.hold(this.held, false, this.picked);
    };
  }

  set quality(q: Quality) {
    this.cost = PARK_QUALITY[q];
    if (this.folk.most === this.cost.folk) return;
    this.group.remove(this.folk.crowd.group);
    this.folk = new ParkFolk(this.world, this.cost.folk);
    this.group.add(this.folk.crowd.group);
    if (this.world.park) this.folk.lay(this.world.park);
  }

  /** Its model's own order: a coaster has no legs where something else stands. */
  private wanted(t: ParkThing): Wanted {
    return t.kind === 'coaster' ? { ...t, off: standsOver(this.world.park!.things.values(), t) } : t;
  }

  private item(id: number): ChunkItem | null {
    const { park } = this.world;
    const f = frameOf(park);
    const t = park?.things.get(id);
    const model = t && this.models.get(this.wanted(t));
    if (!f || !t || !model) return null;
    const [w, d] = siteOf(t);
    const at = toWorld(f, t.u, t.v);
    return {
      x: at.x,
      y: t.y,
      z: at.z,
      yaw: yawOf(f, t),
      model,
      look: false,
      seed: id,
      reach: Math.hypot(w, d) / 2 + 3,
      row0: this.rows.get(id),
    };
  }

  // ---------------------------------------------------------------- a ride somebody sits on

  /** Rides whose moving parts are drawn elsewhere: by whom, and how far round each of them is (radians). */
  private carried = new Map<number, { by: Set<object>; angles: readonly number[] }>();

  /**
   * What turns on this ride is drawn by `who` (`src/seat/rides`), and is so far round; null: no longer. When nobody draws
   * it, it is the city's again, from where they left it. (The player gets on while a friend's ride is still drawn as they
   * saw it from outside: for a moment there are two.)
   */
  carry(id: number, who: object, angles: readonly number[] | null): void {
    const table = this.materials.turning?.table;
    const row = this.rows.get(id);
    const c = this.carried.get(id);
    if (angles) {
      if (c) {
        c.by.add(who);
        c.angles = angles;
      } else this.carried.set(id, { by: new Set([who]), angles });
      if (row) table?.away(row);
    } else if (c?.by.delete(who) && !c.by.size) {
      this.carried.delete(id);
      if (row) table?.back(row, c.angles);
    }
  }
  /** How far round what turns on a ride is now (radians). */
  angles(id: number): readonly number[] {
    return this.carried.get(id)?.angles ?? this.materials.turning?.table.angles(this.rows.get(id) ?? 0) ?? [];
  }
  /** What a ride is painted with, for whoever draws a part of it. */
  get plain(): Material {
    return this.materials.colour[0]!;
  }

  /** All of the park that somebody on foot meets: its things, and its fence and hedges in the city's own metres. */
  stood(): { things: ParkStood[]; edge: Iterable<Float32Array>; laid: Iterable<Float32Array> } {
    const things: ParkStood[] = [];
    for (const id of this.drawn.keys()) {
      const t = this.item(id);
      if (t) things.push({ ...t, gate: this.world.park?.things.get(id)?.kind === 'gate' });
    }
    const edge = [...this.ground.standing.values(), this.sign.standing];
    return { things, edge, laid: this.ground.laid.values() };
  }

  /** Whatever changed in the park, drawn again. */
  private sync(): void {
    const { park } = this.world;
    const f = frameOf(park);
    const table = this.materials.turning?.table;
    const now = new Set<number>();
    if (park && f) {
      for (const t of park.things.values()) {
        const wanted = this.wanted(t);
        const model = this.models.get(wanted);
        now.add(t.id);
        if (!model) continue;
        const key = `${this.models.has(wanted) ? ParkModels.key(wanted) : 'soon'}:${t.u},${t.v},${t.turn},${t.y.toFixed(2)}:${f.x},${f.z}`;
        if (this.drawn.get(t.id) !== key) {
          this.drawn.set(t.id, key);
          const at = toWorld(f, t.u, t.v);
          const was = this.rows.get(t.id);
          const row = model.turns && table ? table.take(model.turns, { x: at.x, y: t.y, z: at.z, yaw: yawOf(f, t), seed: ~t.id }, RUNS, was) : 0; // prettier-ignore
          if (was) table?.drop(was);
          if (row) this.rows.set(t.id, row);
          else this.rows.delete(t.id);
          this.chunks.set(t.id, at);
          if (t.kind === 'coaster') this.board(f, t);
        }
      }
      this.fallen(now);
      const land = `${f.x},${f.z},${f.angle}:${park.land.join('')}`;
      if (land !== this.land || this.terrain !== this.world.terrainVersion) {
        this.ground.drawFence(park, f);
        this.ground.drawLawn(park, f);
      }
      this.land = land;
      this.terrain = this.world.terrainVersion;
      this.ground.drawPaths(park, f);
      this.ground.drawTrim(park, f);
      this.folk.lay(park);
    } else {
      this.fallen(now);
      this.ground.clear();
      this.land = '';
    }
  }
  private terrain = -1;

  /** Taken away: whatever is no longer in the park. */
  private fallen(now: ReadonlySet<number>): void {
    for (const id of [...this.drawn.keys()]) {
      if (now.has(id)) continue;
      this.drawn.delete(id);
      const row = this.rows.get(id);
      if (row) this.materials.turning?.table.drop(row);
      this.rows.delete(id);
      this.chunks.set(id, null);
      this.leave(id);
    }
  }

  /** The coaster's train, on its track where that stands now. */
  private board(f: ParkFrame, t: ParkThing): void {
    const key = ParkModels.key(t);
    let r = this.trains.get(t.id);
    if (r && r.key !== key) {
      this.leave(t.id);
      r = undefined;
    }
    if (!r) {
      r = { key, node: new Group(), near: null, far: null };
      this.trains.set(t.id, r);
      this.group.add(r.node);
    }
    const at = toWorld(f, t.u, t.v);
    r.node.position.set(at.x, t.y, at.z);
    r.node.rotation.y = yawOf(f, t);
  }

  private leave(id: number): void {
    const r = this.trains.get(id);
    if (!r) return;
    r.near?.dispose();
    r.far?.dispose();
    r.node.removeFromParent();
    this.trains.delete(id);
  }

  update(f: LifeFrame): void {
    const t0 = performance.now();
    const dt = Math.min(0.1, Math.max(0, f.time - this.last));
    this.last = f.time;
    const seen = `${this.world.parkVersion}:${this.world.terrainVersion}`;
    if (this.version < 0 || this.seen !== seen) {
      this.version = 0;
      this.seen = seen;
      this.sync();
    }
    this.ground.light(f.night);
    byLamps.value = Math.max(f.night, flashed.value);
    this.chalk.update(f.camera, f.pxPerMetre);
    this.sign.update(f.camera.position);
    this.trial?.train.run(f.time - this.trial.from + WAIT * 0.8, true, dt);
    this.time = f.time;
    this.view.from(f.camera);
    this.chunks.update(f.camera.position, this.range(), false, this.view);
    const { park } = this.world;
    const frame = frameOf(park);
    const gate = gateOf(park);
    const s = this.stats;
    s.things = park?.things.size ?? 0;
    s.waiting = this.models.busy;
    s.trains = 0;
    s.folk = s.riding = 0;
    if (park && frame && gate) {
      const eye = f.camera.position;
      const guests = this.world.stats.park?.guests ?? 0;
      const open = gate.open !== false;
      // (Everybody in a shared city sees them at the same place: by the clock they share, not since this page opened.)
      const clock = this.clock?.() ?? f.time;
      for (const [id, r] of this.trains) {
        const t = park.things.get(id)!;
        const [w, d] = siteOf(t);
        const reach = Math.hypot(w, d) / 2;
        const away = r.node.position.distanceTo(eye) - reach;
        const on = away < this.cost.trains && this.view.sees(r.node.position.x, t.y + 15, r.node.position.z, reach + 15); // prettier-ignore
        r.node.visible = on && id !== this.ridden && !this.busy.has(id);
        if (!r.node.visible) continue;
        const near = away < CLOSE;
        const which = near ? 'near' : 'far';
        if (!r[which]) {
          const c = coasterOf(t.ring!);
          r[which] = new ParkTrain(c.track, c.ride, COASTER_LOOKS[t.look ?? 'noodle']!.train, !near);
          r.node.add(r[which].group);
        }
        if (r.near) r.near.group.visible = near;
        if (r.far) r.far.group.visible = !near;
        // (Two coasters of a kind don't set out together.)
        r[which].run(clock + id * 7.3, open, dt);
        s.trains++;
      }
      const mid = toWorld(frame, 0, 90);
      const off = Math.hypot(eye.x - mid.x, eye.y - gate.y, eye.z - mid.z);
      this.ground.show(off, f.mapOn);
      const near = off < this.cost.near + 160;
      this.folk.crowd.group.visible = near && !f.mapOn;
      if (near) {
        this.folk.update(frame, guests, hourOfDay(f.tick), f.time, dt);
        const { out, riding } = this.folk.count;
        [s.folk, s.riding] = [out, riding];
      }
    } else this.folk.crowd.group.visible = false;
    s.ms = s.ms * 0.95 + (performance.now() - t0) * 0.05;
  }
  private seen = '';

  /** Every mesh again: the graphics card has lost them. */
  redraw(): void {
    this.chunks.reset();
    this.version = -1;
    this.land = '';
  }

  // ---------------------------------------------------------------- what is where

  /** The thing at a place in the world, or null; a coaster is wherever its track goes past. */
  at(x: number, y: number, z: number): number | null {
    const { park } = this.world;
    const f = frameOf(park);
    if (!park || !f) return null;
    const p = toPark(f, x, z);
    let over: number | null = null;
    for (const t of park.things.values()) {
      if (t.kind === 'coaster') {
        const way = passageOf(t).get(fineOf(p.x, p.z));
        if (way && y >= t.y - 0.5 && y <= t.y + way[1] + 3) over = t.id;
        continue;
      }
      const b = boxOf(t);
      if (p.x < b.u0 || p.x > b.u1 || p.z < b.v0 || p.z > b.v1) continue;
      if (y <= t.y + (this.models.get(t)?.height ?? 6) + 0.5) return t.id;
    }
    return over;
  }

  // ---------------------------------------------------------------- in hand

  private hand: { key: string; mesh: Mesh } | null = null;
  private held: InHand | null = null;
  private rough = false;
  private picked: ((i: number) => boolean) | null = null;
  /** The train that tries out a coaster in hand. */
  private trial: { key: string; train: ParkTrain; from: number } | null = null;
  private time = 0;

  /**
   * Something in hand, where it would stand; or null, put away. `rough`: it is being bent this moment, so only its bare
   * track is drawn and no model asked for. `picked`: the points of its track that are to stand out.
   */
  hold(t: InHand | null, rough = false, picked: ((i: number) => boolean) | null = null): void {
    [this.held, this.rough, this.picked] = [t, rough, picked];
    const f = frameOf(this.world.park);
    const model = t && !rough ? this.models.get(t) : null;
    const key = t && model ? ParkModels.key(t) : '';
    if (this.hand && this.hand.key !== key) {
      this.group.remove(this.hand.mesh);
      this.hand.mesh.geometry.dispose();
      this.hand = null;
    }
    const ring = f && t?.kind === 'coaster' ? t.ring! : null;
    const way = ring && !rough ? ParkModels.key(t!) : '';
    if (this.trial && this.trial.key !== way) {
      this.trial.train.group.removeFromParent();
      this.trial.train.dispose();
      this.trial = null;
    }
    const wears = COASTER_LOOKS[t?.look ?? 'noodle']!.train;
    const bare = ring && (!model || picked) ? this.chalk.lay(coasterOf(ring).track, RAILS[wears]!, picked ?? undefined, !model) : this.chalk.lay(null, ''); // prettier-ignore
    if (!t || !f) return;
    if (ring && way && !this.trial) {
      const { track, ride, say } = coasterOf(ring);
      if (!say) {
        this.trial = { key: way, train: new ParkTrain(track, ride, wears, false), from: this.time };
        this.group.add(this.trial.train.group);
      }
    }
    if (model && !this.hand) {
      const mesh = new Mesh(standalone(model), this.materials.colour[0]);
      mesh.name = 'park-hand';
      mesh.frustumCulled = false;
      this.hand = { key, mesh };
      this.group.add(mesh);
    }
    const at = toWorld(f, t.u, t.v);
    const r = rectOf(f, t);
    // On the highest of the ground it would be on, as it is when it is built on a slope.
    let y = 0;
    const g = this.world.ground;
    const [c, s] = [Math.cos(r.angle), Math.sin(r.angle)];
    for (const a of [-1, 0, 1])
      for (const b of [-1, 0, 1])
        y = Math.max(y, g.h(r.x + a * r.hw * c - b * r.hd * s, r.z + a * r.hw * s + b * r.hd * c));
    for (const o of [this.hand?.mesh, bare, this.trial?.train.group]) {
      if (!o) continue;
      o.position.set(at.x, y + 0.25, at.z);
      o.rotation.y = yawOf(f, t);
    }
  }

  /** Is the picture of what is in hand here yet? */
  get holding(): boolean {
    return !!this.hand;
  }
}

const RUNS = { power: true, wind: true };
/** The bare track of a coaster in hand, in its rails' colour. */
const RAILS: Record<string, string> = { caterpillar: '#ff9cc0', dipper: '#e8432e', noodle: '#ffd52e' };

/** A model's geometry about its own middle, for a mesh that is moved about. */
function standalone(m: ModelData) {
  const arr = new Arrays(false);
  appendModel(arr, m, 0, 0, 0, 0, false, undefined, 1);
  const g = arr.geometry();
  g.computeBoundingSphere();
  return g;
}
