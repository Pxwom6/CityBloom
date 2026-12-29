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
import { seeUnder } from '../../street/seeThrough';
import type { Calm } from '../calm';
import { closeBy, Crowd, SHIRTS } from '../crowd';
import { Bulbs, fairMaterial, Pools, type Glow, type Pool } from '../festivalLights';
import { BRIGHT, Merger, stall, type Made } from '../festivalModels';
import { alongRope, onStreet, planStroll, strollAt, type StallKind, type Stroll } from '../festivalPlan';
import { balloons, FarOff } from '../farOff';
import { Sent } from '../geom';
import { Carpet } from './carpet';
import type { LifeFrame } from '../life';
import type { RoadFlow } from '../roadFlow';
import { StreetLine } from '../streetLine';
import { clockThing, CLOCK_THINGS, type ClockThing } from './clockThings';
import { Drops, Lanterns } from './glow';
import { goods } from './goods';
import * as models from './models';
import {
  aroundIt,
  BASIN,
  piecesOf,
  mayorsGate,
  planHigh,
  streetSeed,
  type HighPlan,
  type Piece,
  type Turned,
} from './plan';
import { Rise, RISE } from './rise';
import { Standing, type Thing } from './standing';
import * as thin from './thin';

/**
 * The High Street as it is drawn (docs/plans/high-street.md): strings of flags and lanterns from its first step; then no
 * cars, and tables, a fountain, a market, a dog with an accordion and a big silly clock. It is worked out from the
 * page's copy of the city, the hour and the display's clock alone; the sim knows only which street it is and how far.
 *
 * What stands still is one mesh, thinner in what is further off (`Standing`), and what gets out of the way when a fire
 * engine comes through leaves it while it moves: tables hop aside, bollards and the fountain go down into the street.
 */

/**
 * How many people it has at its fullest, and drops in its fountain; and how near a thing is to be drawn as it is from
 * close to (m).
 */
const LOOKS: Record<Quality, { people: number; drops: number; near: number }> = {
  phone: { people: 54, drops: 32, near: 15 },
  low: { people: 54, drops: 32, near: 15 },
  medium: { people: 100, drops: 56, near: 32 },
  high: { people: 150, drops: 96, near: 64 },
};
/** Of those people: round the dog, behind the stalls, and at the tables; whoever is left strolls. */
const SHARE = { ring: 0.22, stalls: 0.28, tables: 0.24 };
/** Nobody of the town sits at every third table: whoever walks there, and a friend with them, finds one free. */
export const isFree = (table: number): boolean => table % 3 === 1;
/** Their numbers in the crowd: whoever strolls has the first ones. */
const WHO = { ring: 1000, sells: 2000, sits: 3000 };
/** On foot nobody further off than this (m) is drawn. */
const AWAY = 85;
/** Its strings keep every flag, the clock its numbers and the tables their chairs for so much longer; a mug is small. */
const KEEPS = { strings: 3.2, clock: 3, tables: 1.5, goods: 0.75 };
/** Seen from this far, by how far the camera is: all of it, its people, their arms, and the small things that move (m). */
const FAR = { all: 2_600, people: 820, arms: 75, small: 170 };
/** Something comes through: how near it is as each of them gets out of its way (m). */
const WAY = { bollard: 17, table: 10, fountain: 24, people: 26, ring: 30 };
/** From an engine's middle to somebody who has stepped aside; and how near the kerb they may stand: there are stalls (m). */
const ROOM = { side: 1.45, kerb: 1.5 };
const PACE = 1.4 * VEHICLE_SPEED_SCALE * 0.5;
/** On foot after dark a lantern is low until somebody walks under it, and stays bright for a while (s). */
const LAMP = { near: 4.2, low: 0.32, lasts: 9 };
/** How much of their own colour the things on the stalls shine by: under an awning it is dark at noon. */
const SHINES = 0.35;
/** Notes to a step that comes up. */
const POPS = 10;
/** Whatever the hour, people come to look at what has just been paid for: for so long, and the last of it they go home (s). */
const OPENING = { lasts: 60, goes: 15 };
/** Noon, in hours: how long whatever comes out is out. */
export const NOON = { from: 12, lasts: 1.6 };

const WARM = new Color('#ffce7d').convertLinearToSRGB();
const STRING = new Color('#f1e8d6');
const WHITE = new Color('#ffffff');

const smooth = (a: number, b: number, v: number) => {
  const t = Math.max(0, Math.min(1, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
/** How lively it is at an hour, 0 to 1. */
export const bustle = (hour: number): number => smooth(6.5, 9.5, hour) * (1 - 0.9 * smooth(21, 24, hour));

const nothing = () => ({
  ...{ tables: [] as number[], posts: [] as number[] },
  ...{ fountain: -1, lid: -1, doors: -1 },
});

/** Every so many of them, and the last. */
const every = <T>(list: readonly T[], n: number): T[] =>
  list.filter((_, i) => i % n === 0 || i === list.length - 1);

/** Somewhere along it that something drives now. */
interface Coming {
  piece: number;
  /** How far along it, and how far off its middle. */
  s: number;
  v: number;
}
interface Walker {
  piece: number;
  walk: Stroll;
  shirt: Color;
  size: number;
  /** Which way they step out of the way of what comes now: along the street's right, or its left; 0: nothing comes. */
  dodge: number;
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
  /** The step that has just been paid for, if it is to come up before somebody's eyes: from the end nearer to `eye`. */
  pays: { step: number; eye: { x: number; z: number } | null } | null = null;
  /** The next of its things is up: which note of how many. And all of them are. */
  onPop: ((n: number, of: number) => void) | null = null;
  onUp: ((step: number) => void) | null = null;
  readonly rise = new Rise();
  private pops = 0;
  /** For so much longer people have come to look (s). */
  private opening = 0;
  /** How many listen to the dog, players among them. */
  listeners = 0;
  /** Seats kept for the players, by table and seat (`2 * table + seat`), and those that somebody of the town sits in. */
  readonly taken = new Set<number>();
  readonly sitting = new Set<number>();
  /** What stands on the player's own table, and who has had how much of it (for the test API). */
  meal: { name: string; left: number; mine: number; theirs: number } | null = null;
  /** Stalls served by a player: nobody else stands behind them. */
  readonly served = new Set<number>();
  /** How far down the fountain is (0: up). */
  sunk = 0;
  /** What it cost to draw, for the test API. */
  readonly stats = { people: 0, tables: 0, stalls: 0, triangles: 0, ms: 0 };

  private key = '';
  private readonly paint = fairMaterial(SHINES);
  /** Tables and bollards, their parasols in a colour of each one's own. */
  private readonly tints = tintMaterial();
  private readonly solid = new MeshLambertMaterial({ vertexColors: true });
  private standing: Standing | null = null;
  /** Which of the things standing there are the tables, the bollards, the fountain, its lid, and the clock's doors. */
  private which = nothing();
  /** Those of the tables and bollards that are on the move. */
  private tables: Many | null = null;
  private posts: Many | null = null;
  private basin: { group: Group; body: Mesh; drops: Drops } | null = null;
  private dog: Dog | null = null;
  private clock: ClockWork | null = null;
  private readonly bulbs = new Bulbs();
  private readonly pools = new Pools();
  private readonly lanterns = new Lanterns(WARM);
  /** What there is of it from high up. */
  private readonly mark = new FarOff(balloons(), 85);
  private carpet: Carpet | null = null;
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
  /** Its tables and stalls by how near they are to (x, z), on foot or not. */
  private order = {
    ...{ of: null as HighPlan | null, on: false, x: 0, z: 0 },
    ...{ tables: [] as number[], stalls: [] as number[] },
  };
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
    // (Tables that hop aside are painted with the other one, and their parasols are over the camera as well.)
    for (const m of [this.paint.mat, this.tints]) seeUnder(m);
    this.rise.lift(this.paint.mat);
    this.group.name = 'high-street';
    this.group.add(this.crowd.group, this.pools.mesh, this.bulbs.mesh, this.lanterns.mesh, this.mark.group);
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
    this.raise(f);
    const { plan, rise } = this;
    if (!plan) return;
    if (rise.step) this.comesUp(dt);
    this.opening = Math.max(0, this.opening - dt);
    f.camera.getWorldDirection(this.eye).multiplyScalar(f.distance).add(f.camera.position);
    const mid = plan.fountain ?? plan.poles[plan.poles.length >> 1] ?? plan.pieces[0]!.curve.pointAt(0);
    const away = Math.hypot(this.eye.x - mid.x, this.eye.z - mid.z);
    const near = f.distance < FAR.all && away < FAR.all;
    this.group.visible = near;
    if (!near) return;
    const still = this.parts.calm.rest;
    const night = smooth(0.2, 0.7, f.night);
    this.mark.update(f.camera.position, f.time, night, still);
    // (On a data map the colours of the streets mean something.)
    this.carpet?.update(f.mapOn ? 0 : f.distance, night);
    this.paint.time.value = f.time;
    this.paint.on.value = still ? 0 : 1;
    const small = f.distance < FAR.small && away < FAR.small;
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
    const noon = this.noon(f.tick);
    this.clock?.update(hour, noon, small, still);
    const { standing } = this;
    if (standing) {
      if (this.which.doors >= 0) standing.gone(this.which.doors, noon !== null && small);
      // (Its shadow knows nothing of a thing that is on its way up.)
      standing.mesh.castShadow = f.distance < 500 && !rise.step;
      standing.seen(f.camera.position, LOOKS[this.quality].near);
      this.stats.triangles = standing.triangles;
    }
    const people = this.shut && f.distance < FAR.people && away < FAR.people;
    this.crowd.thin(f.distance > FAR.arms);
    this.crowd.begin();
    if (people) this.mingle(plan, f, hour, coming, still);
    this.crowd.end(still ? 0 : f.time);
    this.stats.people = this.crowd.count;
    this.dog?.update(
      f.time,
      small && this.shut,
      still || !this.parts.calm.moving,
      this.lively(hour),
      this.feet,
    );
    this.stats.ms = this.stats.ms * 0.9 + (performance.now() - t0) * 0.1;
  }

  /** What was paid for is on its way up: the dog and the clock with all the rest. */
  private comesUp(dt: number): void {
    const { rise, plan, dog, clock } = this;
    const { step } = rise;
    const done = rise.later(dt);
    if (dog && plan!.busker)
      dog.group.position.y = plan!.busker.y - (step === 4 ? rise.under(plan!.busker) : 0);
    if (clock && plan!.clock)
      clock.group.position.y = plan!.clock.y - (step === 5 ? rise.under(plan!.clock) : 0);
    this.bulbs.mesh.visible = done || step > 1;
    const n = Math.ceil(rise.share * POPS);
    if (n > this.pops) this.onPop?.((this.pops = n), POPS);
    if (done) this.onUp?.(step);
  }

  /** How lively it is now, 0 to 1. */
  private lively(hour: number): number {
    return Math.max(bustle(hour), 0.95 * Math.min(1, this.opening / OPENING.goes));
  }

  /** How it will be laid out once that step is there. */
  planned(step: number): HighPlan {
    return planHigh(this.world, piecesOf(this.world, this.parts.trims), step);
  }

  /** Is it as it was laid out? If not, lay it out again. */
  private raise(f: LifeFrame): void {
    const { world } = this;
    const step = world.stats.highStreet ?? 0;
    const shut = world.closedToCars();
    let key = `${step}:${world.terrainVersion}:${this.quality}`;
    const gate = step ? mayorsGate(world) : null;
    if (gate) key += `:${gate.x},${gate.z}`;
    if (step)
      for (const s of world.netState.segments.values())
        if (s.high)
          key += `|${s.id},${s.a},${s.b},${s.high},${shut.has(s.id)},${world.leadsNowhere(s.id).join()},${this.parts.trims.get(s.id)?.join()},${s.type},${world.net.segmentsAt(s.a).length},${world.net.segmentsAt(s.b).length}`;
    if (key === this.key) return;
    this.key = key;
    this.takeDown();
    const pays = this.pays?.step === step ? this.pays : null;
    this.pays = null;
    this.pops = 0;
    this.rise.stop();
    this.bulbs.mesh.visible = true;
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

    this.mark.group.position.copy(plan.fountain ?? plan.poles[plan.poles.length >> 1]!);
    if (this.shut) this.group.add((this.carpet = new Carpet(world, plan)).mesh);
    if (pays) this.opening = OPENING.lasts;
    // (With no movement wanted it is all there at once.)
    if (pays && this.parts.calm.rest) this.onUp?.(step);
    else if (pays) {
      const ends = pieces.flatMap((p) => [p.curve.pointAt(p.from), p.curve.pointAt(p.to)]);
      const eye = pays.eye ?? f.camera.position;
      ends.sort((a, b) => Math.hypot(a.x - eye.x, a.z - eye.z) - Math.hypot(b.x - eye.x, b.z - eye.z));
      // (One thing by itself is what everybody waits for: it comes first.)
      const it = step === 4 ? plan.busker : step === 5 ? plan.clock : null;
      const deep = step === 5 ? RISE.clock : RISE.deep;
      this.rise.begin(step, it ?? ends[0]!, it ? null : ends.at(-1)!, deep);
    }
    const things = new Laid();
    // (What comes with this step: marked as it is laid out.)
    const now = (of: number) => (things.fresh = this.rise.step === of);
    now(1);
    // The strings and what holds them up: there whether cars drive under them or not. The clock, too.
    const h = Math.round(plan.poles[0]!.h * 10) / 10;
    const [pole, poleThin] = [models.lanternPole(h), thin.pole(h)];
    things.whole = true;
    for (const p of plan.poles) things.put(pole, poleThin, p, p.yaw);
    things.whole = false;
    const glows: Glow[] = [];
    for (const r of plan.ropes) {
      things.rope([r.a, ...alongRope(r, 0.62), r.b]);
      for (const p of alongRope(r, 1.35)) glows.push({ ...p, c: WARM, r: 0.66, hangs: true });
    }
    const [bench, benchThin] = [models.bench(), thin.bench()];
    for (const b of plan.benches) things.put(bench, benchThin, b, b.yaw);
    const which = (this.which = nothing());
    if (plan.clock) {
      now(5);
      const { half, yaw } = plan.clock;
      const [up, floor] = [models.CLOCK.face, models.CLOCK.floor + 0.02];
      things.put(models.clockTower(half), thin.clock(half), plan.clock, yaw, up, KEEPS.clock);
      const at = { ...plan.clock, y: plan.clock.y + floor };
      which.doors = things.put(models.clockShut(), null, at, yaw, 0, KEEPS.clock);
    }
    this.bulbs.hang(glows.filter((_, i) => this.quality === 'high' || i % 2 === 0));

    // What a street without cars has.
    if (this.shut) {
      now(2);
      const [tub, tubThin] = [models.tub(), thin.tub()];
      for (const t of plan.tubs) things.put(tub, tubThin, t, t.yaw);
      const made = new Map<string, Made>();
      const wares = (kind: StallKind) => made.get(kind) ?? made.set(kind, goods(kind)).get(kind)!;
      now(3);
      for (const s of plan.stalls) {
        const awning = BRIGHT[s.colour]!;
        things.put(stall(s.kind, awning, thin.HEAP[s.kind]), thin.stall(s.kind, awning), s, s.yaw);
        things.put(wares(s.kind), null, s, s.yaw, 1, KEEPS.goods, 1);
      }
      now(4);
      if (plan.busker) things.put(models.buskerBox(), thin.buskerBox(), plan.busker, plan.busker.yaw);
      now(2);
      const shades = models.SHADES.map((_, i) => [models.table(i), thin.table(i)] as const);
      which.tables = plan.tables.map((t) => things.put(...shades[t.shade]!, t, t.yaw, 1, KEEPS.tables));
      this.tables = new Many(models.tableGeometry(), this.tints, plan.tables.length, 'high-tables');
      this.group.add(this.tables.mesh);
      this.aside = new Float32Array(plan.tables.length).fill(-1);
      // (The fountain and the bollards have a way of their own to come up.)
      things.fresh = false;
      if (plan.fountain) {
        const { fountain } = plan;
        if (this.rise.step === 2) this.sunk = 1;
        const made = models.fountain();
        which.lid = things.put(models.plate(), models.plate(), fountain, fountain.yaw);
        which.fountain = things.put(made, thin.fountain(), fountain, 0);
        const group = new Group();
        group.position.copy(fountain);
        const body = new Mesh(models.plain(made), this.solid);
        body.castShadow = body.receiveShadow = true;
        body.name = 'high-fountain';
        const drops = new Drops(LOOKS[this.quality].drops);
        group.add(body, drops.mesh);
        this.group.add(group);
        this.basin = { group, body, drops };
      }
      if (plan.busker) {
        this.dog = new Dog(this.solid);
        this.dog.group.position.copy(plan.busker);
        this.dog.group.rotation.y = plan.busker.yaw;
        this.group.add(this.dog.group);
      }
    }
    if (step >= HIGH.closed && plan.bollards.length) {
      things.fresh = false;
      const [post, postThin] = [models.bollard(), thin.bollard()];
      which.posts = plan.bollards.map((b) => things.put(post, postThin, b, 0));
      this.posts = new Many(models.plain(post), this.tints, plan.bollards.length, 'high-bollards');
      this.group.add(this.posts.mesh);
      this.down = new Float32Array(plan.bollards.length).fill(-1);
    }
    this.standing = new Standing(things.build(), things.list, this.paint.mat, 'high-strings');
    this.group.add(this.standing.mesh);
    if (plan.clock) {
      this.clock = new ClockWork(this.thing, this.solid, this.tints);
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
    const many = Math.min(LOOKS[this.quality].people * 0.7, all * 0.5);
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
          ...{ size, own, dodge: 0 },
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
        want = night > 0.05 + 0.5 * (i / n) && !this.unborn(1, plan.poles[i]!.lantern) ? 1 : 0;
      }
      const on = this.lampOn[i]!;
      this.lampOn[i] = on + (want - on) * Math.min(1, dt * (want > on ? 9 : 1.6));
    }
    this.lanterns.update(this.lampOn, night, f.pxPerMetre);
  }

  /** Is it of the step that comes up now, and not up yet? */
  private unborn(step: number, o: { x: number; z: number }): boolean {
    return this.rise.step === step && this.rise.hides(o);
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
      if (l && on !== undefined) {
        const s = l.s0 + Math.sign(l.s1 - l.s0) * m.t;
        out.push({ piece: on, s, v: across(plan.pieces[on]!, s, m) });
      }
      const next = m.legs[m.leg + 1];
      const into = next && by.get(next.seg);
      if (next && into !== undefined) {
        const p = plan.pieces[into]!.curve.pointAt(next.s0);
        // (Still round the corner: it will be in its lane.)
        const lane = Math.sign(next.s1 - next.s0) * Math.max(0, plan.pieces[into]!.half - 2.95);
        if (Math.hypot(p.x - m.x, p.z - m.z) < WAY.bollard) out.push({ piece: into, s: next.s0, v: lane });
      }
    }
    // The player's own fire engine, and a friend's, with its blue lights on.
    for (const s of flow.strangers) {
      if (!s.blue) continue;
      for (const [k, p] of plan.pieces.entries()) {
        const at = p.curve.project(s);
        if (at.d < p.half + 3) out.push({ piece: k, s: at.s, v: across(p, at.s, s) });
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
        const now = ease(this.aside[i]!, near(t, WAY.table) ? 1 : 0, 3.2);
        this.aside[i] = now;
        // (Where it belongs it is one of all those that stand still.)
        this.standing?.gone(this.which.tables[i]!, now > 0);
        if (now <= 0) continue;
        const k = now * 0.75;
        // (A hop: up, and down a little further out.)
        const up = still ? 0 : Math.sin(Math.min(1, now) * Math.PI) * 0.34;
        const lean = still ? 0 : Math.sin(now * Math.PI * 2) * 0.12;
        const n = this.tables.add(models.SHADES[t.shade]!);
        this.tables.at.place(n, t.x + t.out.x * k, t.y + up, t.z + t.out.z * k, t.yaw, lean);
      }
      this.tables.send();
    }
    if (this.posts) {
      for (const [i, b] of plan.bollards.entries()) {
        const now = ease(this.down[i]!, !this.shut || near(b, WAY.bollard) || this.unborn(2, b) ? 1 : 0, 2.6);
        this.down[i] = now;
        this.standing?.gone(this.which.posts[i]!, now > 0);
        // (Right down, it is under the street.)
        if (now > 0 && now < 1) this.posts.at.place(this.posts.add(STRING), b.x, b.y - 1.02 * now, b.z, 0);
      }
      this.posts.send();
    }
    if (plan.busker) this.parted = ease(this.parted, near(plan.busker, WAY.ring) ? 1 : 0, 1.8);
    if (this.basin && plan.fountain) {
      this.sunk = ease(
        this.sunk,
        near(plan.fountain, WAY.fountain) || this.unborn(2, plan.fountain) ? 1 : 0,
        1.5,
      );
      const k = this.sunk * this.sunk * (3 - 2 * this.sunk);
      this.basin.group.position.y = plan.fountain.y - k * 1.95;
      this.basin.body.visible = this.sunk > 0 && this.sunk < 1;
      this.standing?.gone(this.which.fountain, this.sunk > 0);
      this.standing?.gone(this.which.lid, this.sunk === 0);
    }
  }

  /** Is this bollard up, for whoever drives at it? */
  bollardUp(i: number): boolean {
    return this.shut && (this.down[i] ?? 0) < 0.6;
  }

  /** The tables and stalls, the nearest to where one looks first: now and then, for nobody moves that fast. */
  private rank(plan: HighPlan): void {
    const { eye, order } = this;
    const { on } = closeBy;
    if (order.of === plan && order.on === on && Math.hypot(eye.x - order.x, eye.z - order.z) < 4) return;
    const by = (list: readonly { x: number; z: number }[]) => {
      const far = list.map((o) => Math.hypot(o.x - eye.x, o.z - eye.z));
      const near = on ? AWAY : Infinity;
      return [...far.keys()].filter((i) => far[i]! < near).sort((a, b) => far[a]! - far[b]!);
    };
    this.order = { of: plan, on, x: eye.x, z: eye.z, tables: by(plan.tables), stalls: by(plan.stalls) };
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
    const here = this.lively(hour) * wet;
    this.rank(plan);
    const { crowd, order } = this;
    // (A long market would have them all behind its stalls: each kind has its share, and passes on what it doesn't need.)
    const most = LOOKS[this.quality].people;
    let left = 0;
    const share = (k: number) => (left += Math.round(most * k));
    share(SHARE.ring);
    const shirt = (n: number) => SHIRTS[Math.floor(hash2(n, 5, 61) * SHIRTS.length)]!;
    const size = (n: number) => (hash2(n, 6, 61) < 0.18 ? 0.7 : 0.94 + hash2(n, 7, 61) * 0.12);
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
        if (this.unborn(4, p)) continue;
        // (Nobody stands in a player.)
        if (this.feet.some((w) => Math.hypot(w.x - p.x, w.z - p.z) < 0.8)) continue;
        left--;
        this.listeners++;
        const own = hash2(i, 3, 17);
        const w = beat + own * 6.28;
        const dances = !still && own < 0.6;
        // (Two or three jump for it; the others go up and down in their shoes.)
        const up = dances ? Math.abs(Math.sin(w)) * (own < 0.12 ? 0.14 : 0.045) : 0;
        const [x, y, z] = [p.x + (p.aside.x - p.x) * gone, p.y + (p.aside.y - p.y) * gone, p.z + (p.aside.z - p.z) * gone]; // prettier-ignore
        this.person(WHO.ring + i, x, y, z, p.yaw + (dances ? Math.sin(w * 0.5) * 0.3 : 0), shirt(i + 400), up, size(i + 400), dances ? Math.sin(w) * 0.07 : 0); // prettier-ignore
      }
    }
    share(SHARE.stalls);
    // Behind the stalls, as long as the market is open.
    if ((hour > 6.8 && hour < 20.5) || this.opening)
      for (const i of order.stalls) {
        if (this.served.has(i) || left <= 0) continue;
        const s = plan.stalls[i]!;
        if (this.unborn(3, s)) continue;
        left--;
        const sway = still ? 0 : Math.sin(f.time * 0.5 + i * 2) * 0.3;
        this.person(WHO.sells + i, s.x + Math.sin(s.yaw) * 0.25, s.y, s.z + Math.cos(s.yaw) * 0.25, s.yaw + Math.PI / 2 + sway, SHIRTS[6]!); // prettier-ignore
      }
    // At the tables.
    share(SHARE.tables);
    this.sitting.clear();
    for (const i of order.tables) {
      if (isFree(i)) continue;
      const t = plan.tables[i]!;
      if (this.unborn(2, t)) continue;
      for (const [k, c] of t.seats.entries()) {
        const n = i * 2 + k;
        if (left <= 0 || this.taken.has(n) || hash2(n, 1, 61) > here * 0.72) continue;
        left--;
        this.sitting.add(n);
        const hop = Math.max(0, this.aside[i]!);
        const up = still ? 0 : Math.sin(Math.min(1, hop) * Math.PI) * 0.34;
        this.person(WHO.sits + n, c.x + t.out.x * hop * 0.75, c.y - 0.36 + up, c.z + t.out.z * hop * 0.75, c.yaw, shirt(n), 0, size(n), 0, c.y + up - 0.74 * size(n) + 0.48); // prettier-ignore
      }
    }
    share(1 - SHARE.ring - SHARE.stalls - SHARE.tables);
    // And up and down it.
    const { tmp, at } = this;
    for (const [i, w] of this.walkers.entries()) {
      if (left <= 0) break;
      if (w.own > here * 0.95 + 0.02) continue;
      const p = plan.pieces[w.piece]!;
      strollAt(w.walk, f.tick, tmp);
      let { v } = tmp;
      const inBasin = plan.fountain?.piece === w.piece ? tmp.s - plan.fountain.s : Infinity;
      v = aroundIt(v, inBasin, BASIN + 0.45);
      let near = false;
      for (const c of coming) {
        const d = Math.abs(c.s - tmp.s);
        if (c.piece !== w.piece || d > WAY.people) continue;
        near = true;
        w.dodge ||= v < c.v ? -1 : 1;
        v += (stepAside(v, c.v, w.dodge, p.half) - v) * smooth(WAY.people, 8, d);
      }
      if (!near) w.dodge = 0;
      this.lines[w.piece]!.place(tmp.s, v, at);
      if (this.unborn(2, at)) continue;
      if (closeBy.on && Math.hypot(at.x - this.eye.x, at.z - this.eye.z) > AWAY) continue;
      left--;
      const bob = tmp.walking && !still ? Math.abs(Math.sin(f.tick * 1.17 + w.own * 50)) * 0.05 : 0;
      crowd.stroll(i, at.x, at.y, at.z, -(at.angle + tmp.dir), w.shirt, bob, w.size);
    }
  }

  /** One more of them: whoever is near the player the street draws, round and with a face (`Crowd.stroll`). */
  private person(
    id: number,
    x: number,
    y: number,
    z: number,
    yaw: number,
    shirt: Color,
    up = 0,
    size = 1,
    lean = 0,
    sits?: number,
  ): void {
    this.crowd.stroll(id, x, y, z, yaw, shirt, up, size, size, sits, lean);
  }

  private takeDown(): void {
    if (this.standing) {
      this.group.remove(this.standing.mesh);
      this.standing.dispose();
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
    if (this.carpet) {
      this.group.remove(this.carpet.mesh);
      this.carpet.dispose();
    }
    this.standing = this.carpet = null;
    this.tables = this.posts = null;
    this.basin = this.dog = this.clock = null;
    this.plan = null;
    this.step = 0;
    this.shut = false;
    this.sunk = this.parted = 0;
    this.walkers = [];
    this.lines = [];
    this.order.of = null;
    this.taken.clear();
    this.sitting.clear();
    this.served.clear();
    this.crowd.begin();
    this.crowd.end(0);
    this.bulbs.hang([]);
    this.pools.lay([]);
    this.lanterns.hang([]);
    Object.assign(this.stats, { people: 0, tables: 0, stalls: 0, triangles: 0 });
  }
}

/** How far off the middle of its street something is: over on the right, seen along it, is more than nought. */
function across(p: Piece, s: number, o: { x: number; z: number }): number {
  const [q, t] = [p.curve.pointAt(s), p.curve.tangentAt(s)];
  return (o.z - q.z) * t.x - (o.x - q.x) * t.z;
}

/**
 * Where somebody `v` off the middle stands as something goes by at `at`: on the side of it they step to (`way`), or on its
 * other one where there is no room between it and the kerb.
 */
export function stepAside(v: number, at: number, way: number, half: number): number {
  const kerb = half - ROOM.kerb;
  const side = Math.abs(at + way * ROOM.side) > kerb + 0.05 && Math.sign(at) === way ? -way : way;
  const to = at + side * ROOM.side;
  return side * Math.max(side * v, Math.min(kerb, side * to));
}

/** Everything that stands still, laid out one after another: each as it is from close to, and thin. */
class Laid {
  readonly list: Thing[] = [];
  /** What is laid out now has just been paid for. */
  fresh = false;
  /** And never fades before the camera. */
  whole = false;
  private readonly all = new Merger();

  /** `up`: how high the middle of it is. Without a thin shape it isn't there from far off. Returns its number. */
  put(
    near: Made,
    far: Made | null,
    at: Omit<Turned, 'yaw'>,
    yaw: number,
    up = 1,
    keeps = 1,
    /** How far it is in a light of its own, from close to. */
    lit = 0,
  ): number {
    const { all } = this;
    const from = all.corners;
    all.add(near, at, yaw, 1, lit);
    const mid = all.corners;
    if (far) all.add(far, at, yaw);
    return this.listed({ x: at.x, y: at.y + up, z: at.z }, from, mid, keeps);
  }
  /** A string with its flags; from far off no string, and every other flag, twice as wide and of the same colour. */
  rope(line: readonly { x: number; y: number; z: number }[]): void {
    const { all } = this;
    const from = all.corners;
    all.line(every(line, 4), STRING);
    all.pennants(line, BRIGHT, 0.56);
    const mid = all.corners;
    all.pennants(every(line, 2), [BRIGHT[5]!, BRIGHT[1]!, BRIGHT[3]!], 0.7);
    this.listed(line[line.length >> 1]!, from, mid, KEEPS.strings);
  }
  private listed(o: { x: number; y: number; z: number }, from: number, mid: number, keeps: number): number {
    const [{ x, y, z }, { fresh, whole }] = [o, this];
    this.list.push({
      x,
      y,
      z,
      near: [from, mid - from],
      far: [mid, this.all.corners - mid],
      keeps,
      ...{ fresh, whole },
    });
    return this.list.length - 1;
  }
  build(): BufferGeometry {
    return this.all.build();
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
  private n = 0;

  constructor(geometry: BufferGeometry, material: Material, n: number, name: string) {
    this.mesh = new InstancedMesh(geometry, material, Math.max(1, n));
    this.mesh.setColorAt(0, new Color(1, 1, 1));
    this.mesh.count = 0;
    this.mesh.frustumCulled = false;
    this.mesh.castShadow = this.mesh.receiveShadow = true;
    this.mesh.name = name;
    this.at = new Sent(this.mesh.instanceMatrix);
    this.tint = new Sent(this.mesh.instanceColor!);
  }
  /** One more of them this frame, in this colour: which one it is. */
  add(c: Color): number {
    this.tint.colour(this.n * 3, c);
    return this.n++;
  }
  /** That was all of them. */
  send(): void {
    this.mesh.count = this.n;
    this.mesh.visible = this.n > 0;
    this.n = 0;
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
  private readonly loud: Mesh;

  constructor(paint: Material) {
    this.group.name = 'high-dog';
    this.body = new Mesh(models.plain(models.dog()), paint);
    this.body.castShadow = true;
    this.loud = new Mesh(models.plain(models.accordion()), paint);
    this.loud.position.set(0, 0.72, -0.27);
    this.group.add(this.body, this.loud);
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
    this.loud.scale.x = 0.44 + Math.sin(w) * 0.1;
    this.body.rotation.z = rests ? 0 : Math.sin(w) * 0.07;
    this.body.position.y = rests ? 0 : Math.abs(Math.sin(w)) * 0.03;
  }

  dispose(): void {
    for (const m of [this.body, this.loud]) m.geometry.dispose();
  }
}

/** The clock's hands, its four half doors, and what comes out of them. */
class ClockWork {
  readonly group = new Group();
  /** The big one and the little one. */
  private readonly hands: Many;
  private readonly doors: Mesh[] = [];
  private readonly out: Mesh;
  private readonly hole: Mesh;

  constructor(
    private readonly which: ClockThing,
    paint: Material,
    many: Material,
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
    this.hands = new Many(models.plain(models.hand()), many, 2, 'high-hands');
    this.hands.mesh.position.y = face;
    this.hands.mesh.castShadow = false;
    this.group.add(this.hands.mesh);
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
    if (near)
      for (const [i, part] of [hour % 1, (hour % 12) / 12].entries()) {
        const { out, long, wide } = models.HANDS[i]!;
        this.hands.at.place(this.hands.add(WHITE), 0, 0, 0, 0, 0, -part * Math.PI * 2, out, long, wide);
      }
    this.hands.send();
    // (Shut, its doors are painted on: `clockShut`.)
    for (const m of [...this.doors, this.hole]) m.visible = near && noon !== null;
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
    this.hands.dispose();
    for (const m of [this.hole, this.out, this.doors[0]!]) m.geometry.dispose();
  }
}
