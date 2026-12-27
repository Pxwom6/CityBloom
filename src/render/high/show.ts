import {
  Color,
  Group,
  InstancedMesh,
  Mesh,
  MeshLambertMaterial,
  Vector3,
  type BufferGeometry,
  type Material,
} from 'three';
import type { Quality } from '../../client/settings';
import type { ClientWorld } from '../../client/world';
import { HIGH } from '../../data/highStreet';
import { VEHICLE_SPEED_SCALE } from '../../data/civic';
import { hash2 } from '../../sim/rng';
import { hourOfDay, SPEED_TICKS_PER_SECOND } from '../../sim/time';
import type { Calm } from '../calm';
import { closeBy, Crowd, SHIRTS } from '../crowd';
import { Bulbs, fairMaterial, Pools, type Glow, type Pool } from '../festivalLights';
import { BRIGHT, Merger, stall } from '../festivalModels';
import { alongRope, onStreet, planStroll, strollAt, type Stroll } from '../festivalPlan';
import { Sent } from '../geom';
import type { LifeFrame } from '../life';
import type { RoadFlow } from '../roadFlow';
import { StreetLine } from '../streetLine';
import { clockThing, CLOCK_THINGS, type ClockThing } from './clockThings';
import { Drops, Lanterns } from './glow';
import * as models from './models';
import { aroundIt, BASIN, piecesOf, planHigh, streetSeed, type HighPlan } from './plan';

/**
 * The High Street as it is drawn (docs/plans/high-street.md): strings of flags and lanterns from its first step; then no
 * cars, and tables, a fountain, a market, a dog with an accordion and a big silly clock. It is worked out from the
 * page's copy of the city, the hour and the display's clock alone; the sim knows only which street it is and how far.
 *
 * What stands still is one mesh, and what gets out of the way when a fire engine comes through moves by itself: tables
 * hop aside, bollards and the fountain go down into the street.
 */

/** How many people it has at its fullest, and drops in its fountain. */
const LOOKS: Record<Quality, { people: number; drops: number }> = {
  phone: { people: 54, drops: 32 },
  low: { people: 54, drops: 32 },
  medium: { people: 100, drops: 56 },
  high: { people: 150, drops: 96 },
};
/** Seen from this far, by how far the camera is: all of it, its tables, its people, and the small things that move (m). */
const FAR = { all: 2_600, tables: 1_400, people: 820, small: 420 };
/** Something comes through: how near it is as each of them gets out of its way (m). */
const WAY = { bollard: 17, table: 10, fountain: 24, people: 13 };
const PACE = 1.4 * VEHICLE_SPEED_SCALE * 0.5;
/** On foot after dark a lantern is low until somebody walks under it, and stays bright for a while (s). */
const LAMP = { near: 4.2, low: 0.32, lasts: 9 };
/** Noon, in hours: how long whatever comes out is out. */
export const NOON = { from: 12, lasts: 1.6 };

const WARM = new Color('#ffce7d').convertLinearToSRGB();
const STRING = new Color('#f1e8d6');

const smooth = (a: number, b: number, v: number) => {
  const t = Math.max(0, Math.min(1, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
/** How lively it is at an hour, 0 to 1. */
export const bustle = (hour: number): number => smooth(6.5, 9.5, hour) * (1 - 0.9 * smooth(21, 24, hour));

/** Somewhere along it that something drives now. */
interface Coming {
  piece: number;
  s: number;
}
interface Walker {
  piece: number;
  walk: Stroll;
  shirt: Color;
  size: number;
  own: number;
}

export class HighEffects {
  readonly group = new Group();
  quality: Quality;
  plan: HighPlan | null = null;
  step = 0;
  /** No cars along it now. */
  shut = false;
  /** What this town's clock keeps. */
  thing: ClockThing = 'goose';
  /** Whoever walks about down there: the player and their friends (`src/street/high`). Empty from above. */
  readonly feet: { x: number; z: number }[] = [];
  /** A lantern came on over somebody's head: which one, of how many. */
  onLamp: ((i: number, of: number) => void) | null = null;
  /** How many listen to the dog, players among them. */
  listeners = 0;
  /** Seats kept for the players, by table and seat (`2 * table + seat`), and those that somebody of the town sits in. */
  readonly taken = new Set<number>();
  readonly sitting = new Set<number>();
  /** Stalls served by a player: nobody else stands behind them. */
  readonly served = new Set<number>();
  /** How far down the fountain is (0: up). */
  sunk = 0;
  /** What it cost to draw, for the test API. */
  readonly stats = { people: 0, tables: 0, stalls: 0, ms: 0 };

  private key = '';
  private readonly paint = fairMaterial();
  /** Tables and bollards, their parasols in a colour of each one's own. */
  private readonly tints = tintMaterial();
  private readonly solid = new MeshLambertMaterial({ vertexColors: true });
  private strings: Mesh | null = null;
  private things: Mesh | null = null;
  private tables: Many | null = null;
  private posts: Many | null = null;
  private basin: { group: Group; drops: Drops } | null = null;
  private dog: Dog | null = null;
  private clock: ClockWork | null = null;
  private readonly bulbs = new Bulbs();
  private readonly pools = new Pools();
  private readonly lanterns = new Lanterns(WARM);
  private lampOn = new Float32Array(0);
  private lampFor = new Float32Array(0);
  private readonly crowd = new Crowd(170, 1);
  private lines: StreetLine[] = [];
  private walkers: Walker[] = [];
  /** How far each table and each bollard is out of the way, 0 to 1. */
  private aside = new Float32Array(0);
  private down = new Float32Array(0);
  private readonly eye = new Vector3();
  private last = 0;
  private lastTick = 0;
  /** How far the dog's listeners have stepped out of the way, 0 to 1. */
  private parted = 0;
  private readonly tmp = { s: 0, v: 0, dir: 0, walking: false };
  private readonly at = { x: 0, y: 0, z: 0, angle: 0 };

  constructor(
    private readonly world: ClientWorld,
    private readonly parts: {
      trims: ReadonlyMap<number, [number, number]>;
      flow: () => RoadFlow | null;
      calm: Calm;
    },
    quality: Quality,
  ) {
    this.quality = quality;
    this.group.name = 'high-street';
    this.group.add(this.crowd.group, this.pools.mesh, this.bulbs.mesh, this.lanterns.mesh);
  }

  /** How far out of the way a table is (0: where it belongs): whoever sits there goes with it. */
  hop(table: number): number {
    return this.aside[table] ?? 0;
  }

  /** Does something stand in the middle of the street for whoever walks: is it up? */
  get fountainUp(): boolean {
    return !!this.basin && this.sunk < 0.5;
  }

  /** Noon's own time, 0 to 1 while whatever it is is out; null at any other. */
  noon(tick: number): number | null {
    const t = (hourOfDay(tick) - NOON.from) / NOON.lasts;
    return this.clock && t >= 0 && t < 1 ? t : null;
  }

  update(f: LifeFrame): void {
    const t0 = performance.now();
    const dt = Math.max(0, Math.min(0.1, f.time - this.last));
    this.last = f.time;
    this.raise();
    const { plan } = this;
    if (!plan) return;
    f.camera.getWorldDirection(this.eye).multiplyScalar(f.distance).add(f.camera.position);
    const mid = plan.fountain ?? plan.poles[plan.poles.length >> 1] ?? plan.pieces[0]!.curve.pointAt(0);
    const away = Math.hypot(this.eye.x - mid.x, this.eye.z - mid.z);
    const near = f.distance < FAR.all && away < FAR.all;
    this.group.visible = near;
    if (!near) return;
    const still = this.parts.calm.rest;
    const night = smooth(0.2, 0.7, f.night);
    this.paint.time.value = f.time;
    this.paint.on.value = still ? 0 : 1;
    const small = f.distance < FAR.small && away < FAR.small;
    for (const m of [this.strings, this.things]) if (m) m.castShadow = f.distance < 500;
    for (const m of [this.tables, this.posts]) {
      if (!m) continue;
      m.mesh.visible = f.distance < FAR.tables;
      m.mesh.castShadow = small;
    }
    this.lights(plan, f, night, still, dt);
    const coming = this.shut ? this.coming(plan) : [];
    // (By the city's clock where that runs faster: an engine does, too.)
    const quick = Math.max(dt, Math.min(0.3, (f.tick - this.lastTick) / SPEED_TICKS_PER_SECOND[1]));
    this.lastTick = f.tick;
    this.makeWay(plan, coming, quick, still);
    if (this.basin) {
      this.basin.group.visible = this.shut;
      this.basin.drops.mesh.visible = f.distance < FAR.people && this.sunk < 0.05;
      this.basin.drops.update(still ? 0 : f.time, 1 - 0.6 * f.night, f.pxPerMetre);
    }
    const hour = hourOfDay(f.tick);
    this.clock?.update(hour, this.noon(f.tick), small, still);
    const people = this.shut && f.distance < FAR.people && away < FAR.people;
    this.crowd.begin();
    if (people) this.mingle(plan, f, hour, coming, still);
    this.crowd.end(still ? 0 : f.time);
    this.stats.people = this.crowd.count;
    this.dog?.update(f.time, small && this.shut, still || !this.parts.calm.moving, bustle(hour), this.feet);
    this.stats.ms = this.stats.ms * 0.9 + (performance.now() - t0) * 0.1;
  }

  /** Is it as it was laid out? If not, lay it out again. */
  private raise(): void {
    const { world } = this;
    const step = world.stats.highStreet ?? 0;
    const shut = world.closedToCars();
    let key = `${step}:${world.terrainVersion}:${this.quality}`;
    if (step)
      for (const s of world.netState.segments.values())
        if (s.high)
          key += `|${s.id},${s.a},${s.b},${s.high},${shut.has(s.id)},${this.parts.trims.get(s.id)?.join()},${s.type},${world.net.segmentsAt(s.a).length},${world.net.segmentsAt(s.b).length}`;
    if (key === this.key) return;
    this.key = key;
    this.takeDown();
    const pieces = step ? piecesOf(world, this.parts.trims) : [];
    if (!pieces.length) return;
    const plan = planHigh(world, pieces, step);
    this.plan = plan;
    this.step = step;
    this.shut = step >= HIGH.closed && pieces.some((p) => shut.has(p.seg));
    const name = world.netState.segments.get(pieces[0]!.seg)?.name ?? '';
    const seed = streetSeed(name);
    this.thing = CLOCK_THINGS[seed % CLOCK_THINGS.length]!;
    this.lines = pieces.map((p) => new StreetLine(world, p));

    // The strings and what holds them up: there whether cars drive under them or not. The clock, too.
    const strings = new Merger();
    const pole = models.lanternPole(Math.round(plan.poles[0]!.h * 10) / 10);
    for (const p of plan.poles) strings.add(pole, p, p.yaw);
    const glows: Glow[] = [];
    for (const r of plan.ropes) {
      const fine = [r.a, ...alongRope(r, 0.62), r.b];
      strings.line(fine, STRING);
      strings.pennants(fine, BRIGHT, 0.56);
      for (const p of alongRope(r, 1.35)) glows.push({ ...p, c: WARM, r: 0.66, hangs: true });
    }
    const bench = models.bench();
    for (const b of plan.benches) strings.add(bench, b, b.yaw);
    if (plan.clock) strings.add(models.clockTower(plan.clock.half), plan.clock, plan.clock.yaw);
    this.strings = this.put(strings.build(), this.paint.mat, 'high-strings');
    this.bulbs.hang(glows.filter((_, i) => this.quality === 'high' || i % 2 === 0));

    // What a street without cars has.
    if (this.shut) {
      const m = new Merger();
      const tub = models.tub();
      for (const t of plan.tubs) m.add(tub, t, t.yaw);
      if (plan.fountain) m.add(models.plate(), plan.fountain, plan.fountain.yaw);
      for (const s of plan.stalls) m.add(stall(s.kind, BRIGHT[s.colour]!), s, s.yaw);
      if (plan.busker) m.add(models.buskerBox(), plan.busker, plan.busker.yaw);
      this.things = this.put(m.build(), this.paint.mat, 'high-things');
      this.tables = new Many(models.tableGeometry(), this.tints, plan.tables.length, 'high-tables');
      for (const [i, t] of plan.tables.entries()) this.tables.colour(i, models.SHADES[t.shade]!);
      this.group.add(this.tables.mesh);
      this.aside = new Float32Array(plan.tables.length).fill(-1);
      if (plan.fountain) {
        const group = new Group();
        group.position.copy(plan.fountain);
        const body = new Mesh(models.plain(models.fountain()), this.solid);
        body.castShadow = body.receiveShadow = true;
        body.name = 'high-fountain';
        const drops = new Drops(LOOKS[this.quality].drops);
        group.add(body, drops.mesh);
        this.group.add(group);
        this.basin = { group, drops };
      }
      if (plan.busker) {
        this.dog = new Dog(this.solid);
        this.dog.group.position.copy(plan.busker);
        this.dog.group.rotation.y = plan.busker.yaw;
        this.group.add(this.dog.group);
      }
    }
    if (step >= HIGH.closed && plan.bollards.length) {
      this.posts = new Many(
        models.plain(models.bollard()),
        this.tints,
        plan.bollards.length,
        'high-bollards',
      );
      plan.bollards.forEach((_, i) => this.posts!.colour(i, STRING));
      this.group.add(this.posts.mesh);
      this.down = new Float32Array(plan.bollards.length).fill(-1);
    }
    if (plan.clock) {
      this.clock = new ClockWork(this.thing, this.solid);
      this.clock.group.position.copy(plan.clock);
      this.clock.group.rotation.y = plan.clock.yaw;
      this.group.add(this.clock.group);
    }
    this.lay(plan);
    this.lanterns.hang(plan.poles.map((p) => p.lantern));
    this.lampOn = new Float32Array(plan.poles.length);
    this.lampFor = new Float32Array(plan.poles.length);
    this.stroll(plan, seed);
    Object.assign(this.stats, { tables: plan.tables.length, stalls: plan.stalls.length });
  }

  private put(geometry: BufferGeometry, material: Material, name: string): Mesh {
    const mesh = new Mesh(geometry, material);
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.name = name;
    this.group.add(mesh);
    return mesh;
  }

  /** Warm light on the paving, under the lanterns and down the middle. */
  private lay(plan: HighPlan): void {
    const warm = new Color('#5e4222').convertLinearToSRGB();
    const pools: Pool[] = [];
    const { ground } = this.world;
    for (const p of plan.pieces)
      for (let s = p.from + 3; s < p.to; s += 8)
        for (const v of p.half > 6 ? [-p.half * 0.55, p.half * 0.55] : [0]) {
          const q = onStreet(this.world, p, s, v);
          pools.push({
            ...{ x: q.x, y: q.y + 0.2, z: q.z, c: warm, r: 9 },
            tx: (ground.h(q.x + 5, q.z) - ground.h(q.x - 5, q.z)) / 10,
            tz: (ground.h(q.x, q.z + 5) - ground.h(q.x, q.z - 5)) / 10,
          });
        }
    this.pools.lay(pools);
  }

  /** Who strolls there: each their own round of places along one piece of it. */
  private stroll(plan: HighPlan, seed: number): void {
    this.walkers = [];
    if (!this.shut) return;
    const all = plan.pieces.reduce((n, p) => n + p.to - p.from, 0) || 1;
    const many = Math.min(LOOKS[this.quality].people * 0.45, all * 0.5);
    for (const [k, p] of plan.pieces.entries()) {
      if (p.to - p.from < 8) continue;
      const n = Math.round((many * (p.to - p.from)) / all);
      const stops = [...plan.stalls, ...(this.step < 3 ? plan.tables : [])]
        .filter((o) => o.piece === k)
        .map((o) => ({ s: o.s, v: 'v' in o ? o.v : p.half }));
      for (let i = 0; i < n; i++) {
        const own = hash2(seed, i, p.seg);
        const size = hash2(i, seed, 3) < 0.24 ? 0.62 + own * 0.14 : 0.94 + own * 0.12;
        this.walkers.push({
          piece: k,
          walk: planStroll({ from: seed & 0xffff, civic: p.seg }, p, stops, i, PACE * (0.8 + 0.4 * own)),
          shirt: SHIRTS[Math.floor(hash2(i, p.seg, 8) * SHIRTS.length)]!,
          ...{ size, own },
        });
      }
    }
  }

  private lights(plan: HighPlan, f: LifeFrame, night: number, still: boolean, dt: number): void {
    this.bulbs.update(f.time, night, still, f.pxPerMetre);
    this.pools.update(night);
    const n = plan.poles.length;
    const down = closeBy.on;
    for (let i = 0; i < n; i++) {
      let want = 1;
      if (down) {
        const l = plan.poles[i]!.lantern;
        const under = night > 0.15 && this.feet.some((w) => Math.hypot(w.x - l.x, w.z - l.z) < LAMP.near);
        if (under) {
          if (this.lampFor[i]! <= 0) this.onLamp?.(i, n);
          this.lampFor[i] = LAMP.lasts;
        } else this.lampFor[i] = Math.max(0, this.lampFor[i]! - dt);
        want = this.lampFor[i]! > 0 ? 1 : LAMP.low;
      } else {
        this.lampFor[i] = 0;
        // From above they come on one after another, from one end of it to the other.
        want = night > 0.05 + 0.5 * (i / n) ? 1 : 0;
      }
      const on = this.lampOn[i]!;
      this.lampOn[i] = on + (want - on) * Math.min(1, dt * (want > on ? 9 : 1.6));
    }
    this.lanterns.update(this.lampOn, night, f.pxPerMetre);
  }

  /** Where on it something drives, or is about to turn in. */
  private coming(plan: HighPlan): Coming[] {
    const flow = this.parts.flow();
    if (!flow) return [];
    const out: Coming[] = [];
    const by = new Map(plan.pieces.map((p, k) => [p.seg, k]));
    for (const m of flow.movers) {
      if (m.gone || m.kind === 'car') continue;
      const l = m.legs[m.leg];
      const on = l && by.get(l.seg);
      if (l && on !== undefined) out.push({ piece: on, s: l.s0 + Math.sign(l.s1 - l.s0) * m.t });
      const next = m.legs[m.leg + 1];
      const into = next && by.get(next.seg);
      if (next && into !== undefined) {
        const p = plan.pieces[into]!.curve.pointAt(next.s0);
        if (Math.hypot(p.x - m.x, p.z - m.z) < WAY.bollard) out.push({ piece: into, s: next.s0 });
      }
    }
    // The player's own fire engine, and a friend's, with its blue lights on.
    for (const s of flow.strangers) {
      if (!s.blue) continue;
      for (const [k, p] of plan.pieces.entries()) {
        const at = p.curve.project(s);
        if (at.d < p.half + 3) out.push({ piece: k, s: at.s });
      }
    }
    return out;
  }

  private makeWay(plan: HighPlan, coming: readonly Coming[], dt: number, still: boolean): void {
    const near = (o: { piece: number; s: number }, r: number) =>
      coming.some((c) => c.piece === o.piece && Math.abs(c.s - o.s) < r);
    const ease = (was: number, want: number, rate: number) =>
      was < 0 ? want : was + Math.max(-dt * rate, Math.min(dt * rate, want - was));
    if (this.tables) {
      for (const [i, t] of plan.tables.entries()) {
        const was = this.aside[i]!;
        const now = ease(was, near(t, WAY.table) ? 1 : 0, 3.2);
        if (now === was) continue;
        this.aside[i] = now;
        const k = now * 0.75;
        // (A hop: up, and down a little further out.)
        const up = still ? 0 : Math.sin(Math.min(1, now) * Math.PI) * 0.34;
        const lean = still ? 0 : Math.sin(now * Math.PI * 2) * 0.12;
        this.tables.at.place(i, t.x + t.out.x * k, t.y + up, t.z + t.out.z * k, t.yaw, lean);
      }
      this.tables.send();
    }
    if (this.posts) {
      for (const [i, b] of plan.bollards.entries()) {
        const was = this.down[i]!;
        const now = ease(was, !this.shut || near(b, WAY.bollard) ? 1 : 0, 2.6);
        if (now === was) continue;
        this.down[i] = now;
        this.posts.at.place(i, b.x, b.y - 1.02 * now, b.z, 0);
      }
      this.posts.send();
    }
    if (plan.busker) this.parted = ease(this.parted, near(plan.busker, WAY.people + 5) ? 1 : 0, 1.8);
    if (this.basin && plan.fountain) {
      this.sunk = ease(this.sunk, near(plan.fountain, WAY.fountain) ? 1 : 0, 1.5);
      const k = this.sunk * this.sunk * (3 - 2 * this.sunk);
      this.basin.group.position.y = plan.fountain.y - k * 1.95;
    }
  }

  /** Is this bollard up, for whoever drives at it? */
  bollardUp(i: number): boolean {
    return this.shut && (this.down[i] ?? 0) < 0.6;
  }

  /** Everybody who is there now. */
  private mingle(
    plan: HighPlan,
    f: LifeFrame,
    hour: number,
    coming: readonly Coming[],
    still: boolean,
  ): void {
    const wet = f.look.kind === 'storm' || f.look.kind === 'rain' ? 1 - 0.65 * f.look.strength : 1;
    const here = bustle(hour) * wet;
    const { crowd } = this;
    let left = LOOKS[this.quality].people;
    const shirt = (n: number) => SHIRTS[Math.floor(hash2(n, 5, 61) * SHIRTS.length)]!;
    const size = (n: number) => (hash2(n, 6, 61) < 0.18 ? 0.7 : 0.94 + hash2(n, 7, 61) * 0.12);
    // Behind the stalls, as long as the market is open.
    if (hour > 6.8 && hour < 20.5)
      for (const [i, s] of plan.stalls.entries()) {
        if (this.served.has(i) || left <= 0) continue;
        left--;
        const sway = still ? 0 : Math.sin(f.time * 0.5 + i * 2) * 0.3;
        crowd.add(s.x + Math.sin(s.yaw) * 0.25, s.y, s.z + Math.cos(s.yaw) * 0.25, s.yaw + Math.PI / 2 + sway, SHIRTS[6]!); // prettier-ignore
      }
    // Round the dog: as many as it is lively, and all of them if somebody is down there to play for.
    this.listeners = this.feet.filter(
      (w) => plan.busker && Math.hypot(w.x - plan.busker.x, w.z - plan.busker.z) < 6,
    ).length;
    if (plan.busker) {
      const want = Math.round(plan.ring.length * here * 0.8);
      const beat = f.time * 5.2;
      const gone = smooth(0, 1, this.parted);
      for (let i = 0; i < want && left > 0; i++) {
        const p = plan.ring[i]!;
        // (Nobody stands in a player.)
        if (this.feet.some((w) => Math.hypot(w.x - p.x, w.z - p.z) < 0.8)) continue;
        left--;
        this.listeners++;
        const own = hash2(i, 3, 17);
        const w = beat + own * 6.28;
        const dances = !still && own < 0.6;
        const [x, y, z] = [p.x + (p.aside.x - p.x) * gone, p.y + (p.aside.y - p.y) * gone, p.z + (p.aside.z - p.z) * gone]; // prettier-ignore
        crowd.add(x, y, z, p.yaw + (dances ? Math.sin(w * 0.5) * 0.3 : 0), shirt(i + 400), dances ? Math.abs(Math.sin(w)) * 0.12 : 0, size(i + 400), dances ? Math.sin(w) * 0.07 : 0); // prettier-ignore
      }
    }
    // At the tables.
    this.sitting.clear();
    for (const [i, t] of plan.tables.entries())
      for (const [k, c] of t.seats.entries()) {
        const n = i * 2 + k;
        if (left <= 0 || this.taken.has(n) || hash2(n, 1, 61) > here * 0.72) continue;
        left--;
        this.sitting.add(n);
        const hop = Math.max(0, this.aside[i]!);
        const up = still ? 0 : Math.sin(Math.min(1, hop) * Math.PI) * 0.34;
        crowd.add(c.x + t.out.x * hop * 0.75, c.y - 0.36 + up, c.z + t.out.z * hop * 0.75, c.yaw, shirt(n), 0, size(n)); // prettier-ignore
      }
    // And up and down it.
    const { tmp, at } = this;
    for (const [i, w] of this.walkers.entries()) {
      if (left <= 0) break;
      if (w.own > here * 0.95 + 0.02) continue;
      left--;
      const p = plan.pieces[w.piece]!;
      strollAt(w.walk, f.tick, tmp);
      let { v } = tmp;
      const edge = Math.max(0.8, p.half - 1.6);
      for (const c of coming) {
        if (c.piece !== w.piece) continue;
        const d = Math.abs(c.s - tmp.s);
        if (d < WAY.people) v += ((v < 0 ? -edge : edge) - v) * smooth(WAY.people, 6, d);
      }
      if (plan.fountain?.piece === w.piece) v = aroundIt(v, tmp.s - plan.fountain.s, BASIN + 0.45);
      this.lines[w.piece]!.place(tmp.s, v, at);
      const bob = tmp.walking && !still ? Math.abs(Math.sin(f.tick * 1.17 + w.own * 50)) * 0.05 : 0;
      crowd.stroll(i, at.x, at.y, at.z, -(at.angle + tmp.dir), w.shirt, bob, w.size);
    }
  }

  private takeDown(): void {
    for (const m of [this.strings, this.things]) {
      if (!m) continue;
      this.group.remove(m);
      m.geometry.dispose();
    }
    for (const m of [this.tables, this.posts]) {
      if (!m) continue;
      this.group.remove(m.mesh);
      m.dispose();
    }
    if (this.basin) {
      this.group.remove(this.basin.group);
      this.basin.drops.dispose();
      for (const o of this.basin.group.children) (o as Mesh).geometry.dispose();
    }
    for (const w of [this.dog, this.clock]) {
      if (!w) continue;
      this.group.remove(w.group);
      w.dispose();
    }
    this.strings = this.things = null;
    this.tables = this.posts = null;
    this.basin = this.dog = this.clock = null;
    this.plan = null;
    this.step = 0;
    this.shut = false;
    this.sunk = this.parted = 0;
    this.walkers = [];
    this.lines = [];
    this.taken.clear();
    this.sitting.clear();
    this.served.clear();
    this.crowd.begin();
    this.crowd.end(0);
    this.bulbs.hang([]);
    this.pools.lay([]);
    this.lanterns.hang([]);
    Object.assign(this.stats, { people: 0, tables: 0, stalls: 0 });
  }
}

/** Painted by its corners' colours, and what is marked (`aTint`) in its instance's. */
function tintMaterial(): MeshLambertMaterial {
  const mat = new MeshLambertMaterial({ vertexColors: true });
  mat.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aTint;')
      .replace(
        '#include <color_vertex>',
        `vColor = vec4(color, 1.0);
#ifdef USE_INSTANCING_COLOR
vColor.rgb *= mix(vec3(1.0), instanceColor.rgb, aTint);
#endif`,
      );
  };
  mat.customProgramCacheKey = () => 'high-tints';
  return mat;
}

/** Many of one thing, each where it is. */
class Many {
  readonly mesh: InstancedMesh;
  readonly at: Sent;
  private readonly tint: Sent;

  constructor(geometry: BufferGeometry, material: Material, n: number, name: string) {
    this.mesh = new InstancedMesh(geometry, material, Math.max(1, n));
    this.mesh.setColorAt(0, new Color(1, 1, 1));
    this.mesh.count = n;
    this.mesh.frustumCulled = false;
    this.mesh.castShadow = this.mesh.receiveShadow = true;
    this.mesh.name = name;
    this.at = new Sent(this.mesh.instanceMatrix);
    this.tint = new Sent(this.mesh.instanceColor!);
  }
  colour(i: number, c: Color): void {
    this.tint.colour(i * 3, c);
  }
  send(): void {
    this.at.send();
    this.tint.send();
  }
  dispose(): void {
    this.mesh.geometry.dispose();
    this.mesh.dispose();
  }
}

/** Somebody small with something loud. */
class Dog {
  readonly group = new Group();
  private readonly body: Mesh;
  private readonly ends: [Mesh, Mesh];
  private readonly folds: Mesh;

  constructor(paint: Material) {
    this.group.name = 'high-dog';
    const mesh = (g: BufferGeometry) => {
      const m = new Mesh(g, paint);
      m.castShadow = true;
      this.group.add(m);
      return m;
    };
    this.body = mesh(models.plain(models.dog()));
    this.ends = [mesh(models.plain(models.accordionEnd(-1))), mesh(models.plain(models.accordionEnd(1)))];
    this.folds = mesh(models.plain(models.bellows()));
    for (const m of [...this.ends, this.folds]) m.position.set(0, 0.72, -0.27);
  }

  update(
    time: number,
    near: boolean,
    rests: boolean,
    lively: number,
    feet: readonly { x: number; z: number }[],
  ) {
    // (It goes home when everybody else has, and comes back out for whoever walks there at night.)
    this.group.visible = near && (lively > 0.12 || feet.length > 0);
    if (!this.group.visible) return;
    const w = rests ? 0.6 : time * 2.6;
    const wide = 0.24 + Math.sin(w) * 0.1;
    this.ends[0].position.x = -wide / 2 - 0.1;
    this.ends[1].position.x = wide / 2;
    this.folds.scale.x = wide;
    this.body.rotation.z = rests ? 0 : Math.sin(w) * 0.07;
    this.body.position.y = rests ? 0 : Math.abs(Math.sin(w)) * 0.03;
  }

  dispose(): void {
    for (const m of [this.body, ...this.ends, this.folds]) m.geometry.dispose();
  }
}

/** The clock's hands, its four half doors, and what comes out of them. */
class ClockWork {
  readonly group = new Group();
  private readonly hour: Mesh;
  private readonly minute: Mesh;
  private readonly doors: Mesh[] = [];
  private readonly out: Mesh;
  private readonly hole: Mesh;

  constructor(
    private readonly which: ClockThing,
    paint: Material,
  ) {
    this.group.name = 'high-clock';
    const { floor, face } = models.CLOCK;
    const mesh = (g: BufferGeometry, y: number) => {
      const m = new Mesh(g, paint);
      m.position.y = y;
      m.castShadow = true;
      this.group.add(m);
      return m;
    };
    this.hour = mesh(models.plain(models.hand(false)), face);
    this.minute = mesh(models.plain(models.hand(true)), face);
    this.hole = mesh(models.plain(models.clockHole()), floor + 0.02);
    const leaf = models.plain(models.clockDoor());
    // (Two at the front and two at the back, each hinged at its outer edge.)
    for (const e of [1, -1])
      for (const z of [-1, 1]) {
        const d = mesh(leaf, floor + 0.02);
        d.position.x = e * 1.32;
        d.position.z = z * 0.55;
        d.rotation.y = z < 0 ? 0 : Math.PI;
        d.userData = { e, z };
        this.doors.push(d);
      }
    this.out = mesh(models.plain(clockThing(which)), floor + 0.02);
    this.out.visible = false;
  }

  /** `noon`: how far it is through its round, or null. */
  update(hour: number, noon: number | null, near: boolean, still: boolean): void {
    this.hour.rotation.x = -((hour % 12) / 12) * Math.PI * 2;
    this.minute.rotation.x = -(hour % 1) * Math.PI * 2;
    for (const m of [...this.doors, this.hole]) m.visible = near;
    this.out.visible = near && noon !== null;
    const t = noon ?? -1;
    // Out of the front, half way round, a turn in front of everybody, and in again at the back.
    const front = smooth(0, 0.07, t) - smooth(0.3, 0.38, t);
    const back = smooth(0.6, 0.68, t) - smooth(0.92, 0.99, t);
    for (const d of this.doors) {
      const { e, z } = d.userData as { e: number; z: number };
      const open = (e > 0 ? front : back) * 1.9;
      // (Outwards, whichever way that is for each.)
      d.rotation.y = (z < 0 ? 0 : Math.PI) + open * z * e * -1;
    }
    if (noon === null) return;
    const go = smooth(0.18, 0.44, t) * 0.5 + smooth(0.6, 0.84, t) * 0.5;
    const reach = smooth(0.06, 0.18, t) - smooth(0.84, 0.95, t);
    const r = 0.45 + (models.CLOCK.rail - 0.45) * reach;
    const a = go * Math.PI;
    this.out.position.x = Math.cos(a) * r;
    this.out.position.z = Math.sin(a) * r;
    // Along the rail, and once round on itself in the middle of it all.
    const spin = smooth(0.46, 0.58, t) * Math.PI * 2;
    const way = reach < 1 ? (t < 0.5 ? 0 : Math.PI) : a + Math.PI / 2;
    this.out.rotation.y = -(way + (reach < 1 && t > 0.5 ? Math.PI : 0)) + (still ? 0 : spin);
    if (still) return;
    const shake = this.which === 'washer' ? 0.05 : 0.02;
    this.out.position.y =
      models.CLOCK.floor + 0.02 + Math.abs(Math.sin(t * 90)) * (this.which === 'washer' ? 0.07 : 0.03);
    this.out.rotation.z = Math.sin(t * (this.which === 'washer' ? 260 : 60)) * shake;
  }

  dispose(): void {
    for (const m of [this.hour, this.minute, this.hole, this.out, this.doors[0]!]) m.geometry.dispose();
  }
}
