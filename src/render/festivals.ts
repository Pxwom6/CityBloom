/**
 * Festivals on screen (City Life, feature 3; docs/plans/city-life-parts.md): the street in front of the
 * park closed and full of stalls, strings of bunting and bulbs across it, people strolling, a band,
 * fireworks at night, and at the stadium a match with its crowd (`matchDay.ts`). Drawn from the frame's
 * stats (`CityStats.festivals`) and the display clock alone; the sim knows nothing of it.
 *
 * Everything that stands still is laid out once (`festivalPlan.ts`) and merged into one mesh, so a fair is
 * about a dozen draw calls at any size. The street is closed through the traffic's own rules
 * (`RoadFlow.closeStreets`, which the renderer calls with `streets`), and those who walk there from home
 * come along the pavements (`guests`, for `PedestrianRenderer`).
 */
import { Color, Group, Mesh, MeshLambertMaterial, Vector3, type BufferGeometry } from 'three';
import type { ClientWorld } from '../client/world';
import { prefersReducedMotion, type Quality } from '../client/settings';
import { VEHICLE_SPEED_SCALE } from '../data/civic';
import { FESTIVAL, rocketsLast, type FestivalId } from '../data/festivals';
import type { SoundName } from '../audio/sounds';
import type { FestivalNow } from '../sim/systems/festivals';
import type { TripSample } from '../sim/systems/traffic';
import { buildingYaw } from './buildings';
import type { Calm } from './calm';
import { Crowd, SHIRTS } from './crowd';
import { Bulbs, Drift, Pools, SWAY, type Glow, type Pool } from './festivalLights';
import { BRIGHT, DRESS, Merger, carouselTop, pole, prop, stall } from './festivalModels';
import {
  alongRope,
  dice,
  onStreet,
  planFair,
  planStroll,
  siteOf,
  strollAt,
  type FairPlan,
  type Site,
  type Street,
  type Stroll,
} from './festivalPlan';
import { walksTo } from './festivalWalks';
import { Fireworks, Shell, glowing } from './fireworks';
import type { LifeFrame } from './life';
import { MatchEffects } from './matchDay';
import type { RoadFlow } from './roadFlow';

/** What each effect may cost at a quality; 0 is off. (`Calm.soft` tones the flashes down besides.) */
export interface FestivalQuality {
  /** Sparks in the air at once. */
  sparks: number;
  /** Lamps on the strings, and people in the crowd. */
  lights: number;
  crowd: number;
  /** Spectators to be seen in the stadium's stands. */
  stands: number;
}
export const FESTIVAL_QUALITY: Record<Quality, FestivalQuality> = {
  phone: { sparks: 560, lights: 330, crowd: 110, stands: 700 },
  low: { sparks: 640, lights: 330, crowd: 130, stands: 800 },
  medium: { sparks: 960, lights: 480, crowd: 180, stands: 1_200 },
  high: { sparks: 1_920, lights: 1_000, crowd: 400, stands: 2_400 },
};

/** What it drew last frame (the test API's `getFestivals().drawn`). */
export interface FestivalStats {
  sparks: number;
  lights: number;
  crowd: number;
  /** Stalls standing, and streets closed. */
  stalls: number;
  closed: number;
  /** Spectators in the stands. */
  stands: number;
  /** Its own work this frame (ms), smoothed. */
  ms: number;
}

/** People walking there or home by the pavements, beside the ones the sim's trips put there (`PedestrianRenderer`). */
export interface Guests {
  trips: readonly TripSample[];
  many: number;
  /** On their way home. */
  home: boolean;
  /** Their shirts, or null for any. */
  shirts: readonly Color[] | null;
}

/** Nothing of a fair is drawn from further than this, but the fireworks; nor people from further than that (m). */
const FAR = 2_600;
const CROWD_FAR = 820;
/** A walking pace, metres a tick, and a stroller's share of it. */
export const PACE = 1.4 * VEHICLE_SPEED_SCALE;
const STROLL = 0.55;
/** Seconds of real time the show's clock may run ahead by, for each that passes: at 3× it isn't three times as fast. */
const SHOW_MOST = 1.35;
/** Heard this near the middle of the view (m): the band and the crowd, and a rocket. */
const HEARD = { band: 260, rocket: 1_500 };

const NO_STREETS: ReadonlySet<number> = new Set();
const STRING = new Color('#f1e8d6');
const smooth = (a: number, b: number, v: number) => {
  const t = Math.max(0, Math.min(1, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** The colours the bulbs shine in, by festival. */
const BULB: Partial<Record<FestivalId, readonly string[]>> = {
  lights: ['#ffd98a', '#ff7a66', '#ffd98a', '#8fd4ff', '#ffd98a', '#9dffac'],
  newyear: ['#ffd98a', '#fff3d6', '#9fc8ff'],
  midsummer: ['#ffcf7a', '#ff8f7a', '#9fdcff', '#ffe28a', '#b9ff9f'],
  townday: ['#ffd98a', '#ff8f7a', '#9fdcff'],
};
const WARM = ['#ffce7d'];

interface Goer {
  x: number;
  y: number;
  z: number;
  yaw: number;
  shirt: Color;
  size: number;
  /** A throw of their own: when they come and go, and the beat they dance on. */
  own: number;
  does: 'keep' | 'play' | 'dance' | 'stand' | 'sit';
}

/** The middle of a street, a sample a metre, so a hundred strollers don't each search the curve every frame. */
class StreetLine {
  private readonly at: Float32Array;
  private readonly n: number;
  constructor(world: ClientWorld, st: Street) {
    this.n = Math.max(2, Math.ceil(st.curve.length) + 1);
    this.at = new Float32Array(this.n * 5);
    for (let i = 0; i < this.n; i++) {
      const s = Math.min(st.curve.length, i);
      const p = onStreet(world, st, s, 0);
      const t = st.curve.tangentAt(s);
      this.at.set([p.x, p.y, p.z, t.x, t.z], i * 5);
    }
  }
  place(s: number, v: number, out: { x: number; y: number; z: number; angle: number }): void {
    const f = Math.max(0, Math.min(this.n - 1.001, s));
    const i = Math.floor(f);
    const k = f - i;
    const a = this.at;
    const j = i * 5;
    const tx = a[j + 3]! + (a[j + 8]! - a[j + 3]!) * k;
    const tz = a[j + 4]! + (a[j + 9]! - a[j + 4]!) * k;
    out.x = a[j]! + (a[j + 5]! - a[j]!) * k - tz * v;
    out.y = a[j + 1]! + (a[j + 6]! - a[j + 1]!) * k;
    out.z = a[j + 2]! + (a[j + 7]! - a[j + 2]!) * k + tx * v;
    out.angle = Math.atan2(tz, tx);
  }
}

/** The fair that is up: what was laid out for it, and those who are at it. */
interface Fair {
  key: string;
  now: FestivalNow;
  site: Site;
  plan: FairPlan;
  mesh: Mesh<BufferGeometry, MeshLambertMaterial>;
  line: StreetLine | null;
  goers: Goer[];
  strolls: { walk: Stroll; shirt: Color; size: number; own: number }[];
  parade: number;
  ride: { group: Group; body: Mesh; bulbs: Bulbs } | null;
  guests: Guests;
}

export class FestivalEffects {
  readonly group = new Group();
  readonly stats: FestivalStats = { sparks: 0, lights: 0, crowd: 0, stalls: 0, closed: 0, stands: 0, ms: 0 };
  /** Shells open at their widest now: a photographer waits for a couple. */
  get bloom(): number {
    return this.fireworks.bloom;
  }
  quality: FestivalQuality = FESTIVAL_QUALITY.high;
  /** The traffic, for people to step aside from what still comes through (set by the renderer). */
  flow: RoadFlow | null = null;
  /** The trees in a civic building's garden (set by the renderer): the winter lights are wound round them. */
  trees: ((civic: number) => { x: number; y?: number; z: number; s: number; species: number }[]) | null =
    null;
  /** A sound of the fair's, for the page to play (set by the game). */
  onSound: ((name: SoundName) => void) | null = null;
  /** Streets closed for it now (`RoadFlow.closeStreets`), and who is walking there. */
  streets: ReadonlySet<number> = NO_STREETS;
  guests: Guests | null = null;
  readonly match: MatchEffects;

  private fair: Fair | null = null;
  private moved = false;
  private show = 0;
  private lastTime = 0;
  private lastTick = -1;
  private readonly crowd = new Crowd(460, 24);
  private readonly bulbs = new Bulbs();
  private readonly pools = new Pools();
  private readonly fireworks = new Fireworks();
  private readonly petals = new Drift(false);
  private readonly lanterns = new Drift(true);
  private readonly material: MeshLambertMaterial;
  private readonly swayTime = { value: 0 };
  private readonly swayOn = { value: 1 };
  private readonly eye = new Vector3();
  private bandAt = 0;
  private readonly tmp = { s: 0, v: 0, dir: 0, walking: false };
  private readonly at = { x: 0, y: 0, z: 0, angle: 0 };

  constructor(
    protected readonly world: ClientWorld,
    protected readonly calm: Calm,
    private readonly lessMotion: () => boolean = prefersReducedMotion,
  ) {
    this.group.name = 'festivals';
    this.material = new MeshLambertMaterial({ vertexColors: true });
    this.material.onBeforeCompile = (s) => {
      s.uniforms.uSwayTime = this.swayTime;
      s.uniforms.uSwayOn = this.swayOn;
      s.vertexShader = s.vertexShader
        .replace(
          '#include <common>',
          `#include <common>\nattribute float aSway;\nuniform float uSwayTime;\nuniform float uSwayOn;\n${SWAY}`,
        )
        .replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\nif (aSway > 0.5) transformed += sway(position, uSwayTime, uSwayOn);',
        );
    };
    this.material.customProgramCacheKey = () => 'festival-fair';
    this.group.add(
      this.crowd.group,
      this.pools.mesh,
      this.petals.mesh,
      this.bulbs.mesh,
      this.lanterns.mesh,
      this.fireworks.mesh,
    );
    this.fireworks.onBurst = (shell, x, z) => {
      if (Math.hypot(x - this.eye.x, z - this.eye.z) > HEARD.rocket) return;
      this.onSound?.(shell === Shell.Crackle || shell === Shell.Willow ? 'fireworkCrackle' : 'firework');
    };
    this.match = new MatchEffects(world, calm, lessMotion);
    this.match.onSound = (name) => this.onSound?.(name);
    this.group.add(this.match.group);
  }

  /** Did the closed streets change since this was last asked? */
  takeStreetsMoved(): boolean {
    const was = this.moved;
    this.moved = false;
    return was;
  }

  /** These streets (a battle's) and the fair's. */
  closedWith(others: ReadonlySet<number>): ReadonlySet<number> {
    if (!this.streets.size) return others;
    return others.size ? new Set([...others, ...this.streets]) : this.streets;
  }

  update(f: LifeFrame): void {
    const t0 = performance.now();
    const real = Math.max(0, Math.min(0.1, f.time - this.lastTime));
    this.lastTime = f.time;
    const ticks = this.lastTick < 0 ? 0 : Math.max(0, Math.min(30, f.tick - this.lastTick));
    this.lastTick = f.tick;
    if (ticks > 0) this.show += Math.min(ticks / 8, real * SHOW_MOST);
    // The point the camera looks at.
    f.camera.getWorldDirection(this.eye).multiplyScalar(f.distance).add(f.camera.position);
    const st = this.world.stats.festivals;
    const now = st?.now ?? null;
    const key = now ? this.keyOf(now) : '';
    if (key !== (this.fair?.key ?? '')) this.raise(now, key);
    this.match.flow = this.flow;
    this.match.update(f, st?.match ?? null, this.show, this.eye, this.quality);
    if (this.fair) this.draw(this.fair, f);
    this.shut();
    this.stats.stands = this.match.stands;
    this.stats.crowd = this.crowd.count + this.match.people;
    this.stats.ms = this.stats.ms * 0.9 + (performance.now() - t0) * 0.1;
  }

  /** What the fair is laid out from: another festival, another road under it or another quality lays it again. */
  private keyOf(now: FestivalNow): string {
    const civic = this.world.civics.get(now.civic);
    const snow = this.world.stats.weather.snow > 0.35;
    // (Its park may be moved in the middle of it, too.)
    const at = civic && `${civic.x},${civic.z},${buildingYaw(civic)}`;
    return `${now.id}:${now.size}:${now.civic}:${now.from}:${civic?.def}:${civic?.look ?? ''}:${at}:${this.world.roadsVersion}:${this.world.terrainVersion}:${this.quality.crowd}:${snow}`;
  }

  /** The streets closed now, the fair's and the match's together. */
  private shut(): void {
    const mine = this.fair?.site.street?.seg;
    const theirs = this.match.street;
    const want = new Set([mine, theirs].filter((s): s is number => s !== undefined && s !== null));
    if (want.size === this.streets.size && [...want].every((s) => this.streets.has(s))) {
      this.guests = this.match.guests ?? this.fair?.guests ?? null;
      return;
    }
    this.streets = want.size ? want : NO_STREETS;
    this.stats.closed = this.streets.size;
    this.moved = true;
    this.guests = this.match.guests ?? this.fair?.guests ?? null;
  }

  private nothing(): void {
    this.crowd.begin();
    this.crowd.end(0);
    this.bulbs.mesh.visible = false;
    this.pools.mesh.visible = false;
    this.petals.mesh.visible = false;
    this.lanterns.mesh.visible = false;
    this.fireworks.clear();
    Object.assign(this.stats, { sparks: 0, lights: 0, crowd: 0, stalls: 0 });
  }

  /** Take the old fair down, and put the new one up. */
  private raise(now: FestivalNow | null, key: string): void {
    const old = this.fair;
    if (old) {
      this.group.remove(old.mesh);
      old.mesh.geometry.dispose();
      if (old.ride) {
        this.group.remove(old.ride.group);
        old.ride.body.geometry.dispose();
        old.ride.bulbs.dispose();
      }
    }
    this.fair = null;
    this.nothing();
    if (!now) return;
    const civic = this.world.civics.get(now.civic);
    if (!civic) return;
    const site = siteOf(this.world, now, buildingYaw(civic));
    if (!site) return;
    const plan = planFair(this.world, site, now);
    const dress = DRESS[now.id] ?? BRIGHT;
    const snowy = this.world.stats.weather.snow > 0.35;
    const m = new Merger();
    for (const s of plan.stalls) m.add(stall(s.kind, dress[s.colour]!), s, s.yaw);
    let ride: Fair['ride'] = null;
    for (const p of plan.props) {
      const k = p.kind === 'barrier' ? 1 : p.size;
      m.add(prop(p.kind, p.size, p.colour, snowy), p, p.yaw, k);
      if (p.kind !== 'carousel') continue;
      const top = new Merger();
      top.add(carouselTop(), { x: 0, y: 0, z: 0 }, 0, k);
      const group = new Group();
      group.position.set(p.x, p.y, p.z);
      const body = new Mesh(top.build(), this.material);
      body.castShadow = true;
      const bulbs = new Bulbs();
      bulbs.hang(top.lamps.map((l) => ({ ...l, c: l.c.clone().convertLinearToSRGB() })));
      group.add(body, bulbs.mesh);
      this.group.add(group);
      ride = { group, body, bulbs };
    }
    const tall = new Map<number, ReturnType<typeof pole>>();
    for (const p of plan.poles) {
      const h = Math.round(p.h * 10) / 10;
      if (!tall.has(h)) tall.set(h, pole(h));
      m.add(tall.get(h)!, p, 0);
    }
    const glows = this.dressRopes(now, plan, m, dress);
    const mesh = new Mesh(m.build(), this.material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.name = 'festival-fair';
    this.group.add(mesh);
    this.light(now, site, m, glows);
    this.fair = {
      key,
      now: { ...now },
      site,
      plan,
      mesh,
      line: site.street ? new StreetLine(this.world, site.street) : null,
      ride,
      ...this.people(now, site, plan),
      guests: {
        trips: site.street
          ? walksTo(this.world, now.civic, site.street.seg, site.street.s, now.size === 'big' ? 60 : 24)
          : [],
        many: 0,
        home: false,
        shirts: null,
      },
    };
    this.stats.stalls = plan.stalls.length;
    // Petals on Blossom Day, paper over a birthday, and lanterns let go into the winter's night.
    const middle = site.street ? onStreet(this.world, site.street, site.street.s, 0) : site;
    const wide = now.size === 'big' ? 46 : 24;
    const many = Math.round(this.quality.sparks / 6);
    if (FESTIVAL.get(now.id)!.looks.includes('blossom'))
      this.petals.over(middle, wide, 13, many, 0.13, ['#f7b6cc', '#fbd9e4', '#ee8fb0'].map(glowing));
    else if (now.id === 'townday')
      this.petals.over(
        middle,
        wide,
        15,
        Math.round(many * 0.8),
        0.14,
        ['#e0483e', '#2f7fd6', '#f2b430', '#3aa35c', '#ffffff'].map(glowing),
        true,
      );
    else this.petals.count = 0;
    if (now.id === 'lights' && now.size === 'big')
      this.lanterns.over(
        onSiteBack(site),
        16,
        95,
        Math.min(70, Math.round(this.quality.sparks / 26)),
        0.75,
        ['#ffb45a', '#ffc978', '#ff9a4a'].map(glowing),
      );
    else this.lanterns.count = 0;
    this.fireworks.setSparks(this.quality.sparks);
  }

  /** What hangs from the strings: bunting by day, bulbs by night, paper lanterns and pompoms where they suit. */
  private dressRopes(now: FestivalNow, plan: FairPlan, m: Merger, dress: readonly Color[]): Glow[] {
    const glows: Glow[] = [];
    const winter = now.id === 'lights' || now.id === 'newyear';
    const lanterns = FESTIVAL.get(now.id)!.looks.includes('lanterns');
    const length = plan.ropes.reduce((a, r) => a + Math.hypot(r.a.x - r.b.x, r.a.z - r.b.z), 0);
    const step = Math.max(winter ? 0.9 : 1.25, length / (this.quality.lights * 0.5));
    const colours = (BULB[now.id] ?? WARM).map(glowing);
    const paper = lanterns
      ? now.id === 'harvest'
        ? ['#f08a2e', '#f3b13c', '#d9572e']
        : ['#d9433a', '#f0c04a', '#f4efe2']
      : null;
    const pompom = now.id === 'blossom' ? ['#f7b6cc', '#ffffff', '#ee8fb0'] : null;
    let n = 0;
    for (const [k, r] of plan.ropes.entries()) {
      const fine = [r.a, ...alongRope(r, 0.62), r.b];
      m.line(fine, STRING);
      if (!winter) m.pennants(fine, dress, now.id === 'harvest' ? 0.5 : 0.62);
      for (const p of alongRope(r, step)) {
        const c = colours[n++ % colours.length]!;
        glows.push({ ...p, c, r: 0.78 * Math.sqrt(step / 1.1), hangs: true });
      }
      const balls = paper ?? pompom;
      if (!balls || (winter && k % 2)) continue;
      for (const [i, p] of alongRope(r, 3.1).entries()) {
        const hex = balls[(i + k) % 3]!;
        m.ball(p, pompom ? 0.24 : 0.3, new Color(hex), pompom ? 1 : 1.2);
        if (paper) glows.push({ x: p.x, y: p.y - 0.42, z: p.z, c: glowing('#ffa650'), r: 1.5, hangs: true });
      }
    }
    return glows;
  }

  /** Hang the bulbs and lay their pools: the strings', the stalls' and the trees'. */
  private light(now: FestivalNow, site: Site, m: Merger, glows: Glow[]): void {
    for (const l of m.lamps)
      glows.push({
        x: l.x,
        y: l.y,
        z: l.z,
        r: Math.min(1.5, l.r * 1.3),
        c: l.c.clone().convertLinearToSRGB(),
      });
    if (now.id === 'lights') {
      // Every tree in the park wired up, bottom to top.
      const colours = ['#ffd98a', '#ff7a66', '#8fd4ff', '#9dffac'].map(glowing);
      const trees = this.trees?.(site.id) ?? [];
      const each = Math.max(
        8,
        Math.min(34, Math.floor((this.quality.lights * 0.35) / Math.max(1, trees.length))),
      );
      for (const [k, t] of trees.entries())
        for (let i = 0; i < each; i++) {
          const u = i / (each - 1);
          const cone = t.species === 0;
          const h = (cone ? 1.4 + 4.6 * u : 1.9 + 3 * u) * t.s;
          const r =
            (cone ? 2.0 * (1 - u * 0.95) : 2.05 * Math.sqrt(Math.max(0.05, 1 - (u * 2 - 1) ** 2))) * t.s;
          const a = u * 22 + k;
          glows.push({
            x: t.x + Math.cos(a) * r,
            y: (t.y ?? site.y) + h,
            z: t.z + Math.sin(a) * r,
            c: colours[(i + k) % 4]!,
            r: 0.62,
          });
        }
    }
    this.bulbs.hang(thin(glows, this.quality.lights));
    this.stats.lights = this.bulbs.count;
    const warm = glowing(now.id === 'newyear' ? '#4e3d2a' : '#5e4222');
    const pools: Pool[] = [];
    const rise = (x: number, z: number) => ({
      tx: (this.world.ground.h(x + 5, z) - this.world.ground.h(x - 5, z)) / 10,
      tz: (this.world.ground.h(x, z + 5) - this.world.ground.h(x, z - 5)) / 10,
    });
    const st = site.street;
    if (st) {
      const gap = 7;
      for (let s = st.from + 2; s < st.to; s += gap)
        for (const v of st.half > 6 ? [-st.half * 0.55, st.half * 0.55] : [0]) {
          const p = onStreet(this.world, st, s, v);
          pools.push({ ...p, y: p.y + 0.24, c: warm, r: 11, ...rise(p.x, p.z) });
        }
    }
    const soft = warm.clone().multiplyScalar(0.55);
    const n = site.w > 30 ? 4 : 2;
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++) {
        const x = ((i + 0.5) / n - 0.5) * site.w;
        const z = ((j + 0.5) / n - 0.5) * site.d;
        const c = Math.cos(site.yaw);
        const s = Math.sin(site.yaw);
        pools.push({
          x: site.x + x * c + z * s,
          y: site.y + 0.3,
          z: site.z - x * s + z * c,
          c: soft,
          r: (site.w / n) * 1.15,
        });
      }
    this.pools.lay(pools);
  }

  /** Who is there: behind the stalls, in the band, about the park and up and down the street. */
  private people(
    now: FestivalNow,
    site: Site,
    plan: FairPlan,
  ): { goers: Goer[]; strolls: Fair['strolls']; parade: number } {
    const n = Math.round(this.quality.crowd * (now.size === 'big' ? 1 : 0.5));
    let k = 0;
    const roll = () => dice(now, 50_000 + ++k);
    const shirt = () => SHIRTS[Math.floor(roll() * SHIRTS.length)]!;
    const size = () => (roll() < 0.22 ? 0.62 + roll() * 0.14 : 0.94 + roll() * 0.12);
    const goers: Goer[] = [];
    for (const s of plan.stalls.slice(0, Math.max(6, Math.round(n * 0.2))))
      goers.push({
        x: s.x + Math.sin(s.yaw) * 0.25,
        y: s.y,
        z: s.z + Math.cos(s.yaw) * 0.25,
        yaw: s.yaw + Math.PI / 2,
        shirt: SHIRTS[6]!,
        size: 1,
        own: roll(),
        does: 'keep',
      });
    if (plan.band) {
      const b = plan.band;
      const coat = DRESS[now.id]?.[0] ?? BRIGHT[0]!;
      for (const [x, z] of [
        [1.1, 1.05],
        [-1.45, 0.35],
        [-0.3, -0.5],
        [0.4, -0.6],
      ] as const) {
        const c = Math.cos(b.yaw);
        const s = Math.sin(b.yaw);
        goers.push({
          x: b.x + x * c + z * s,
          y: b.y,
          z: b.z - x * s + z * c,
          yaw: b.yaw + Math.PI / 2,
          shirt: coat,
          size: 1.02,
          own: roll(),
          does: 'play',
        });
      }
    }
    for (const s of plan.sit)
      goers.push({ ...s, y: s.y - 0.52, shirt: shirt(), size: size(), own: roll(), does: 'sit' });
    const parade =
      now.size === 'big' && FESTIVAL.get(now.id)!.looks.includes('parade') && site.street
        ? Math.min(18, Math.round(n * 0.14))
        : 0;
    const left = Math.max(0, n - goers.length - parade);
    const st = site.street;
    const walking = st ? Math.min(Math.round(left * 0.58), Math.round((st.to - st.from) * 1.3)) : 0;
    const standing = Math.min(plan.stand.length, left - walking);
    for (const s of plan.stand.slice(0, standing))
      goers.push({
        x: s.x,
        y: s.y,
        z: s.z,
        yaw: s.yaw,
        shirt: shirt(),
        size: size(),
        own: roll(),
        does: s.near === 'band' ? 'dance' : 'stand',
      });
    const strolls: Fair['strolls'] = [];
    for (let i = 0; i < walking; i++)
      strolls.push({
        walk: planStroll(now, st!, plan.stalls, i, PACE * STROLL * (0.8 + 0.4 * roll())),
        shirt: shirt(),
        size: size(),
        own: roll(),
      });
    return { goers, strolls, parade };
  }

  private draw(fair: Fair, f: LifeFrame): void {
    const { now, site, plan } = fair;
    const still = this.lessMotion();
    const away = Math.hypot(this.eye.x - site.x, this.eye.z - site.z);
    const near = f.distance < FAR && away < FAR;
    fair.mesh.visible = near;
    fair.mesh.castShadow = f.distance < 500;
    this.swayTime.value = this.show;
    this.swayOn.value = still ? 0 : 1;
    const night = smooth(0.25, 0.8, f.night);
    this.bulbs.update(this.show, near ? night : 0, still, f.pxPerMetre);
    this.pools.update(near ? night : 0);
    if (fair.ride) {
      fair.ride.group.visible = near;
      // It goes round while it's open, and takes its time about it.
      fair.ride.group.rotation.y = still ? 0 : this.show * 0.55;
      fair.ride.bulbs.update(this.show, night, still, f.pxPerMetre);
    }
    const span = now.until - now.from;
    const t = f.tick - now.from;
    const day = 1 - night;
    const paper = now.id === 'townday' ? (1 - smooth(span * 0.45, span * 0.55, t)) * day : 1;
    this.petals.update(
      this.show,
      near && f.distance < 900 ? paper * (still ? 0.5 : 1) : 0,
      0.35 + 0.65 * day,
      f.pxPerMetre,
    );
    this.lanterns.update(this.show, night * smooth(span * 0.4, span * 0.5, t), 1, f.pxPerMetre);
    // The fireworks: once it is dark, over the festival's last hours, done as it closes.
    let k: number | null = null;
    if (plan.rockets.length && night > 0.6) {
      const last = rocketsLast(now.id, now.size === 'big');
      const from = span - last;
      if (t > from && t < span - 12) k = (t - from) / (last - 12);
    }
    this.fireworks.update(
      this.show,
      k,
      plan.rockets,
      now.size === 'big',
      this.calm.soft,
      now.from + now.civic,
      f.pxPerMetre,
    );
    this.stats.sparks = this.fireworks.alive;
    // People come over the first part of it and go home over the last.
    const here = 0.3 + 0.7 * smooth(0, span * 0.2, t) - 0.8 * smooth(span * 0.92, span, t);
    fair.guests.home = t > span * 0.8;
    fair.guests.many = Math.round(
      (now.size === 'big' ? 90 : 34) *
        Math.min(1, this.quality.crowd / 260) *
        (t < span * 0.7 || fair.guests.home ? 1 : 0.3),
    );
    this.crowd.begin();
    if (near && f.distance < CROWD_FAR && away < CROWD_FAR) this.mingle(fair, f, here, still);
    // (The parade's flags hang still too.)
    this.crowd.end(still ? 0 : this.show);
    if (plan.band && this.calm.moving && away < HEARD.band && f.distance < 420 && f.time > this.bandAt) {
      this.bandAt = f.time + 7.2;
      this.onSound?.('fairBand');
    }
  }

  private mingle(fair: Fair, f: LifeFrame, here: number, still: boolean): void {
    const beat = this.show * 5.2;
    for (const g of fair.goers) {
      if (g.does !== 'keep' && g.does !== 'play' && g.own > here) continue;
      let up = 0;
      let lean = 0;
      let { yaw } = g;
      if (!still && g.does !== 'sit') {
        const w = beat + g.own * 6.28;
        if (g.does === 'dance' && g.own < 0.75) {
          up = Math.abs(Math.sin(w)) * 0.16;
          lean = Math.sin(w) * 0.09;
          yaw += Math.sin(w * 0.5) * 0.5;
        } else if (g.does === 'play') {
          up = Math.abs(Math.sin(beat + g.own)) * 0.07;
          lean = Math.sin(beat + g.own * 2) * 0.12;
        } else yaw += Math.sin(this.show * 0.35 + g.own * 30) * 0.45;
      }
      this.crowd.add(g.x, g.y, g.z, yaw, g.shirt, up, g.size, lean);
    }
    const st = fair.site.street;
    if (!st || !fair.line) return;
    const { tmp, at } = this;
    const aside = this.comingThrough(st);
    const t = f.tick - fair.now.from;
    const edge = Math.max(0.8, st.half - 1.6);
    for (const w of fair.strolls) {
      if (w.own > here) continue;
      strollAt(w.walk, t, tmp);
      let v = tmp.v;
      // Something with a bell or a siren is coming: they stand aside for it.
      for (const s of aside) {
        const d = Math.abs(s - tmp.s);
        if (d < 14) v += ((v < 0 ? -edge : edge) - v) * smooth(14, 7, d);
      }
      fair.line.place(tmp.s, v, at);
      const bob = tmp.walking && !still ? Math.abs(Math.sin(f.tick * 0.9 * 1.3 + w.own * 50)) * 0.05 : 0;
      this.crowd.add(at.x, at.y, at.z, -(at.angle + tmp.dir), w.shirt, bob, w.size);
    }
    this.parade(fair, st, fair.line, t, aside, here, still);
  }

  /** Where along the street something still drives: a bus, a fire engine, or a car that was on it as it closed. */
  private comingThrough(st: Street): number[] {
    const out: number[] = [];
    for (const m of this.flow?.movers ?? []) {
      if (m.gone) continue;
      const l = m.legs[m.leg];
      if (l?.seg === st.seg) out.push(l.s0 + Math.sign(l.s1 - l.s0) * m.t);
    }
    return out;
  }

  /**
   * The parade: two by two up the middle of the street and back again, flags at the front and all along. With
   * less motion asked for it is drawn up in the middle of the street, and stands there.
   */
  private parade(
    fair: Fair,
    st: Street,
    line: StreetLine,
    t: number,
    aside: number[],
    here: number,
    still: boolean,
  ): void {
    if (!fair.parade || here < 0.5) return;
    const from = st.from + 2;
    const to = st.to - 2;
    const run = to - from;
    const round = run * 2;
    const v0 = 0.75;
    const { at } = this;
    const coat = BRIGHT[1]!;
    // (How far the first of them has come: half the column past the middle, where it stands.)
    const gone = still ? Math.min(run, (run + ((fair.parade - 1) >> 1) * 1.55) / 2) : t * PACE * 0.62;
    for (let i = 0; i < fair.parade; i++) {
      const row = Math.floor(i / 2);
      const u = (((gone - row * 1.55) % round) + round) % round;
      const back = u > run;
      const s = back ? to - (u - run) : from + u;
      // Turning round at each end, they cross over.
      const turn = Math.min(1, Math.min(u, Math.abs(u - run), round - u) / 1.6);
      const lane = (back ? -1 : 1) * v0 * turn;
      let v = lane + (i % 2 ? 0.42 : -0.42);
      // They part for what comes through, one of each two to either side, and close up behind it.
      const edge = Math.max(0.8, st.half - 1.6);
      for (const a of aside) v += ((i % 2 ? edge : -edge) - v) * smooth(14, 7, Math.abs(a - s));
      line.place(s, v, at);
      const yaw = -(at.angle + (back ? Math.PI : 0));
      const step = still ? 0 : Math.abs(Math.sin(this.show * 5 + row * 0.4)) * 0.08;
      this.crowd.add(at.x, at.y, at.z, yaw, coat, step, 1.02, 0, SHIRTS[6]!);
      if (i % 2 === 0) {
        const c = BRIGHT[(row * 2) % 6]!;
        this.crowd.flag(at.x, at.y + step, at.z, yaw + Math.PI, c, SHIRTS[6]!);
      }
    }
  }
}

/** No more lamps than a quality may have: every so many is left out, and the rest shine a little wider. */
function thin(list: Glow[], most: number): Glow[] {
  if (list.length <= most) return list;
  const share = most / list.length;
  const wider = Math.min(1.35, Math.sqrt(1 / share));
  return list
    .filter((_, i) => Math.floor((i + 1) * share) > Math.floor(i * share))
    .map((g) => ({ ...g, r: g.r * wider }));
}

/** The back of the park, where lanterns are let go. */
function onSiteBack(site: Site): { x: number; y: number; z: number } {
  return {
    x: site.x + Math.sin(site.yaw) * site.d * 0.2,
    y: site.y + 1,
    z: site.z + Math.cos(site.yaw) * site.d * 0.2,
  };
}
