/**
 * A match day on screen (City Life, feature 3): the stadium's stands filling with the two clubs' colours,
 * supporters down the closed street with their flags, two teams and a ball on the pitch, the score over
 * the ground, and the roar when one goes in. All of it is read from today's match (`MatchSummary`: who, when, and
 * when each goal goes in) and the display clock, so every player of a shared city sees the same goals at
 * the same moment; the runs and passes in between are only for show.
 *
 * The ground is the hand-made stadium's (`assets/models/stadium.glb`): three tiers round a 60 by 40 pitch.
 */
import {
  type Camera,
  CanvasTexture,
  Color,
  Group,
  InstancedBufferAttribute,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshLambertMaterial,
  Quaternion,
  SRGBColorSpace,
  Sprite,
  SpriteMaterial,
  Vector3,
} from 'three';
import type { ClientWorld } from '../client/world';
import type { SoundName } from '../audio/sounds';
import { VEHICLE_SPEED_SCALE } from '../data/civic';
import { FINAL_NAMES, LEAGUE, clubOf, type Club } from '../data/festivals';
import { hash2 } from '../sim/rng';
import type { MatchSummary } from '../sim/systems/season';
import { buildingYaw } from './buildings';
import type { Calm } from './calm';
import { ModelBuilder } from './assets/builder';
import { Crowd, SHIRTS } from './crowd';
import { Bulbs, Drift, Pools } from './festivalLights';
import { DRESS, Merger, stall } from './festivalModels';
import { onStreet, streetOf, type Street } from './festivalPlan';
import type { FestivalQuality, Guests } from './festivals';
import { walksTo } from './festivalWalks';
import { Fireworks, Shell, glowing } from './fireworks';
import type { LifeFrame } from './life';
import type { RoadFlow } from './roadFlow';

/** The stands' rows: how far out along each axis (m), and how high its people's feet are. */
const ROWS: readonly [number, number, number][] = [
  [47.2, 32.2, 4.06],
  [49.0, 34.0, 4.06],
  [51.2, 36.0, 9.06],
  [53.0, 37.6, 9.06],
  [55.2, 39.4, 14.06],
  [57.0, 41.0, 14.06],
];
/** The pitch, halved, and how high its grass is; the gates in the front wall. */
const PITCH = { x: 30, z: 20, y: 0.24 };
/** The lamps of the four masts, and the pools of light they throw on the pitch (x, z, metres across, halved). */
const FLOODLIGHTS: readonly [number, number][] = [
  [-50.6, -39],
  [-50.6, 39],
  [50.6, -39],
  [50.6, 39],
];
const FLOODLIT: readonly [number, number, number][] = [
  [-16, 0, 27],
  [16, 0, 27],
  [0, 0, 32],
];
const GATES = [-30, -10, 10, 30];
const FRONT = -47;
/** The visitors have this much of the ground, round from this corner (radians). */
const AWAY = { from: 0.55, wide: 0.72 };

const PACE = 1.4 * VEHICLE_SPEED_SCALE;
const TICKS_AN_HOUR = 60;
/** Ticks before the kick-off the ground opens, and after the whistle that it is empty by. */
const OPENS = 150;
const EMPTY = LEAGUE.after * TICKS_AN_HOUR - 30;
/** Heard this near the middle of the view (m). */
const HEARD = 420;
const FAR = 2_600;
const CLOSE = 900;
/** Players and spectators are drawn a little larger than life, to be seen from the height a player builds at. */
const LARGE = 1.6;

const smooth = (a: number, b: number, v: number) => {
  const t = Math.max(0, Math.min(1, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** A spectator: a head and shoulders, ten triangles. */
function seatGeometry() {
  const m = new ModelBuilder();
  const white = new Color(1, 1, 1);
  m.box(-0.2, 0.2, 0, 1.05, -0.27, 0.27, white);
  const body = m.build();
  const h = new ModelBuilder();
  h.box(-0.13, 0.13, 1.05, 1.38, -0.13, 0.13, new Color('#d9a883'));
  const head = h.build();
  const merged = new Merger();
  merged.add({ model: body, lamps: [] }, { x: 0, y: 0, z: 0 }, 0);
  merged.add({ model: head, lamps: [] }, { x: 0, y: 0, z: 0 }, 0);
  const g = merged.build();
  // `aSway` marks the head here: it keeps its own colour.
  const n = body.pos.length / 3;
  const a = g.getAttribute('aSway');
  for (let i = 0; i < a.count; i++) a.setX(i, i < n ? 0 : 1);
  return g;
}

/** What the match has come to at a tick: the score, the minute, and which half. */
export interface Scoreline {
  phase: 'before' | 'first' | 'break' | 'second' | 'over';
  home: number;
  away: number;
  /** 0 to 90. */
  minute: number;
  pens?: [number, number];
}

export function scoreAt(m: MatchSummary, tick: number): Scoreline {
  const t = tick - m.kickOff;
  const { half } = LEAGUE;
  const rest = LEAGUE.break;
  const home = m.home.filter((g) => g <= t).length;
  const away = m.away.filter((g) => g <= t).length;
  if (t < 0) return { phase: 'before', home: 0, away: 0, minute: 0 };
  if (t < half) return { phase: 'first', home, away, minute: Math.floor(t) + 1 };
  if (t < half + rest) return { phase: 'break', home, away, minute: 45 };
  if (tick < m.until) return { phase: 'second', home, away, minute: Math.min(90, Math.floor(t - rest) + 1) };
  return { phase: 'over', home, away, minute: 90, ...(m.pens ? { pens: m.pens } : {}) };
}

/**
 * The minute as a match's clocks show it, the board over the ground and the City panel alike: to the next five (a
 * minute is an eighth of a second), so that no two of them on a screen, or on two friends', say different ones.
 */
export const matchClock = (line: Scoreline): string => `${Math.max(5, Math.ceil(line.minute / 5) * 5)}′`;

/** Ticks a pass takes, and how many of them the ball lies in the net. */
const PASS = 4;

/** Where the ball is on the pitch at a tick of play (x along it, z across; `up` off the grass). */
export function ballAt(m: MatchSummary, tick: number, out: { x: number; z: number; up: number }): void {
  const t = tick - m.kickOff;
  const { half } = LEAGUE;
  const rest = LEAGUE.break;
  if (t < 0 || (t >= half && t < half + rest) || tick >= m.until) {
    out.x = out.z = out.up = 0;
    return;
  }
  // The city attacks the far end first, and changes ends at half time.
  const ends = t < half ? 1 : -1;
  const k = Math.floor(t / PASS);
  const spot = (i: number): [number, number] => {
    for (const [list, way] of [
      [m.home, ends],
      [m.away, -ends],
    ] as const)
      for (const g of list) {
        const at = Math.round(g / PASS);
        if (i === at || i === at + 1) return [way * (PITCH.x + 0.7), (hash2(at, 3, m.kickOff) - 0.5) * 4];
        if (i === at + 2) return [0, 0];
        if (i === at - 1) return [way * 21, (hash2(i, 4, m.kickOff) - 0.5) * 24];
      }
    if (i <= 0 || i === Math.ceil((half + rest) / PASS)) return [0, 0];
    return [(hash2(i, 1, m.kickOff) * 2 - 1) * 23, (hash2(i, 2, m.kickOff) * 2 - 1) * 17];
  };
  const a = spot(k);
  const b = spot(k + 1);
  const u = t / PASS - k;
  // A pass is struck hard and rolls out.
  const e = 1 - (1 - u) ** 1.7;
  out.x = a[0] + (b[0] - a[0]) * e;
  out.z = a[1] + (b[1] - a[1]) * e;
  const long = Math.hypot(b[0] - a[0], b[1] - a[1]);
  out.up = long > 22 ? 4 * u * (1 - u) * Math.min(5, long * 0.12) : 0;
}

/** Where each of eleven stands when nothing is happening, for a side attacking +x (shares of the half-pitch). */
const SHAPE: readonly [number, number][] = [
  [-0.95, 0],
  [-0.62, -0.66],
  [-0.68, -0.22],
  [-0.68, 0.22],
  [-0.62, 0.66],
  [-0.22, -0.72],
  [-0.28, -0.24],
  [-0.28, 0.24],
  [-0.22, 0.72],
  [0.22, -0.26],
  [0.22, 0.26],
];

interface Ground {
  key: string;
  m: MatchSummary;
  x: number;
  y: number;
  z: number;
  yaw: number;
  street: Street | null;
  home: Club;
  away: Club;
  shirts: { home: Color; trim: Color; away: Color; awayTrim: Color };
  guests: Guests;
}

export class MatchEffects {
  readonly group = new Group();
  /** The score over the ground: a sign for the player, not part of the city (photo mode hides it). */
  readonly signs = new Group();
  /** The street closed for it, or null. */
  street: number | null = null;
  guests: Guests | null = null;
  /** Spectators drawn. */
  stands = 0;
  onSound: ((name: SoundName) => void) | null = null;
  /** The traffic, for people to step aside from (set by the renderer). */
  flow: RoadFlow | null = null;
  /** People drawn in the street and on the pitch. */
  get people(): number {
    return this.crowd.count;
  }

  private ground: Ground | null = null;
  private readonly crowd = new Crowd(280, 26);
  private seats: InstancedMesh | null = null;
  private seatTime = { value: 0 };
  /** How each side's supporters feel: 0 sitting, 1 on their feet; and where a wave has got to round the ground. */
  private seatMood = { value: new Vector3(0, 0, -9) };
  private readonly paper = new Drift(false);
  private readonly fireworks = new Fireworks();
  private readonly lamps = new Bulbs();
  private readonly lit = new Pools();
  private readonly fair: { mesh: Mesh | null } = { mesh: null };
  private board: { sprite: Sprite; canvas: HTMLCanvasElement; tex: CanvasTexture; said: string } | null =
    null;
  private readonly m = new Matrix4();
  private readonly q = new Quaternion();
  private readonly p = new Vector3();
  private readonly s = new Vector3();
  private readonly up = new Vector3(0, 1, 0);
  private readonly ball = { x: 0, z: 0, up: 0 };
  /** The last tick shown, to hear what happened since. */
  private was = NaN;
  private murmur = 0;

  constructor(
    private readonly world: ClientWorld,
    private readonly calm: Calm,
    private readonly lessMotion: () => boolean,
  ) {
    this.group.name = 'match-day';
    this.group.add(
      this.crowd.group,
      this.paper.mesh,
      this.fireworks.mesh,
      this.lamps.mesh,
      this.lit.mesh,
      this.signs,
    );
    this.fireworks.onBurst = (shell) =>
      this.onSound?.(shell === Shell.Crackle || shell === Shell.Willow ? 'fireworkCrackle' : 'firework');
  }

  update(f: LifeFrame, m: MatchSummary | null, show: number, eye: Vector3, quality: FestivalQuality): void {
    const civic = m ? this.world.civics.get(m.civic) : undefined;
    const soon = !!m && !!civic && f.tick > m.kickOff - OPENS - 40 && f.tick < m.until + EMPTY;
    const key = soon
      ? `${m.civic}:${m.name}:${m.kickOff}:${this.world.roadsVersion}:${quality.stands}:${this.world.stats.cityName}`
      : '';
    if (key !== (this.ground?.key ?? '')) this.lay(soon ? m : null, key, quality);
    const g = this.ground;
    if (!g || !m) {
      this.was = NaN;
      return;
    }
    g.m = m;
    const away = Math.hypot(eye.x - g.x, eye.z - g.z);
    const near = f.distance < FAR && away < FAR;
    const still = this.lessMotion();
    const t = f.tick;
    const line = scoreAt(m, t);
    // Supporters on their way in, there, or on their way home.
    // (Drawn fuller than it is: a third of the seats taken is a poor crowd to look at, not to count.)
    const full = Math.sqrt(m.crowd / LEAGUE.seats);
    const inside =
      smooth(m.kickOff - OPENS, m.kickOff - 6, t) * (1 - smooth(m.until + 14, m.until + EMPTY, t));
    this.hear(m, t, away, f);
    this.stand(g, full * inside, t, show, near && f.distance < 1_900, still, line);
    this.score(g, line, near && f.distance < 1_500 && t > m.kickOff - OPENS && t < m.until + EMPTY * 0.8, f);
    this.crowd.begin();
    if (near && f.distance < CLOSE && away < CLOSE) {
      if (line.phase !== 'before' && line.phase !== 'over' && line.phase !== 'break')
        this.play(g, t, show, still);
      this.supporters(g, t, still, quality);
    }
    this.crowd.end(show);
    if (this.fair.mesh) this.fair.mesh.visible = near;
    // The floodlights come on with the dusk, and go off once the ground has emptied.
    const on = near ? smooth(0.2, 0.7, f.night) * smooth(m.until + EMPTY, m.until + EMPTY - 20, t) : 0;
    this.lamps.update(show, on, true, f.pxPerMetre);
    this.lit.update(on);
    // Whatever was won, it rains paper in the club's colours, and after dark they let some rockets off.
    const won = m.won && m.won !== 'spoon' ? t - m.until : -1;
    const party = won >= 0 && won < 100 ? 1 - smooth(70, 100, won) : 0;
    this.paper.update(show, near ? party * (still ? 0.4 : 1) : 0, 0.45 + 0.55 * (1 - f.night), f.pxPerMetre);
    this.fireworks.update(
      show,
      party > 0 && f.night > 0.5 ? Math.min(1, won / 90) : null,
      party > 0 ? GATES.map((x) => this.onGround(g, x, 47, 0.1)) : [],
      true,
      this.calm.soft,
      m.kickOff,
      f.pxPerMetre,
    );
    g.guests.home = t > m.until - 4;
    g.guests.many = Math.round(
      130 * Math.min(1, quality.crowd / 260) * (t < m.kickOff - 6 || g.guests.home ? 1 : 0),
    );
  }

  private onGround(g: Ground, x: number, z: number, y: number): { x: number; y: number; z: number } {
    const c = Math.cos(g.yaw);
    const s = Math.sin(g.yaw);
    return { x: g.x + x * c + z * s, y: g.y + y, z: g.z - x * s + z * c };
  }

  /** The ground made ready for a match, or put away after it. */
  private lay(m: MatchSummary | null, key: string, quality: FestivalQuality): void {
    this.ground = null;
    this.street = null;
    this.guests = null;
    this.stands = 0;
    this.crowd.begin();
    this.crowd.end(0);
    this.paper.mesh.visible = false;
    this.lamps.mesh.visible = false;
    this.lit.mesh.visible = false;
    this.fireworks.clear();
    if (this.seats) {
      this.group.remove(this.seats);
      this.seats.geometry.dispose();
      (this.seats.material as MeshLambertMaterial).dispose();
      this.seats.dispose();
      this.seats = null;
    }
    if (this.fair.mesh) {
      this.group.remove(this.fair.mesh);
      this.fair.mesh.geometry.dispose();
      (this.fair.mesh.material as MeshLambertMaterial).dispose();
      this.fair.mesh = null;
    }
    if (this.board) this.board.sprite.visible = false;
    const civic = m && this.world.civics.get(m.civic);
    if (!m || !civic) return;
    const yaw = buildingYaw(civic);
    const street = streetOf(this.world, civic, yaw, 95);
    const home = clubOf(this.world.stats.cityName);
    const away = clubOf(m.name, home);
    const shirts = {
      home: new Color(home.shirt),
      trim: new Color(home.trim),
      away: new Color(away.shirt),
      awayTrim: new Color(away.trim),
    };
    // Most of those on foot are the city's, and one in five came with the visitors.
    const kits = [shirts.home, shirts.home, shirts.home, shirts.trim, shirts.away];
    this.ground = {
      key,
      m,
      x: civic.x,
      y: civic.y,
      z: civic.z,
      yaw,
      street,
      home,
      away,
      shirts,
      guests: {
        trips: street ? walksTo(this.world, civic.id, street.seg, street.s, 90) : [],
        many: 0,
        home: false,
        shirts: kits,
      },
    };
    this.guests = this.ground.guests;
    this.street = street?.seg ?? null;
    if (street) {
      // Scarves and pies, across the road from the gates.
      const merged = new Merger();
      const v = -street.side * (street.half - 0.2);
      const cloth = [new Color(home.shirt), DRESS.harvest![0]!, new Color(home.shirt), new Color(away.shirt)];
      for (const [i, ds] of [-34, -12, 12, 34].entries()) {
        const s = street.s + ds;
        if (s < street.from + 3 || s > street.to - 3) continue;
        const at = onStreet(this.world, street, s, v);
        merged.add(stall(i % 2 ? 'food' : 'gifts', cloth[i]!), at, at.yaw + (v > 0 ? 0 : Math.PI));
      }
      if (merged.triangles) {
        this.fair.mesh = new MeshOf(merged);
        this.group.add(this.fair.mesh);
      }
    }
    this.fillStands(this.ground, quality.stands);
    const g = this.ground;
    const white = glowing('#fff3d2');
    this.lamps.hang(FLOODLIGHTS.map(([x, z]) => ({ ...this.onGround(g, x, z, 31.5), c: white, r: 5.5 })));
    const pool = glowing('#4c5146');
    this.lit.lay(FLOODLIT.map(([x, z, r]) => ({ ...this.onGround(g, x, z, 0.5), c: pool, r })));
    this.paper.over(
      { x: civic.x, y: civic.y + 1, z: civic.z },
      46,
      34,
      Math.round(quality.sparks / 4),
      0.24,
      [glowing(home.shirt), glowing(home.trim), glowing('#ffffff')],
      true,
    );
    this.fireworks.setSparks(quality.sparks);
  }

  /** Seat everybody there could be, in the order they come in; the frame says how many have. */
  private fillStands(g: Ground, most: number): void {
    const places: { x: number; z: number; y: number; a: number }[] = [];
    const round = ROWS.reduce((n, [a, b]) => n + Math.PI * (a + b), 0);
    const gap = round / most;
    for (const [i, [a, b, y]] of ROWS.entries()) {
      const n = Math.floor((Math.PI * (a + b)) / gap);
      for (let k = 0; k < n; k++) {
        const u = ((k + (i % 2) * 0.5) / n) * Math.PI * 2;
        places.push({ x: Math.cos(u) * a, z: Math.sin(u) * b, y, a: u });
      }
    }
    // Shuffled, so the ground fills up everywhere at once.
    for (let i = places.length - 1; i > 0; i--) {
      const j = Math.floor(hash2(i, 11, g.m.kickOff) * (i + 1));
      [places[i], places[j]] = [places[j]!, places[i]!];
    }
    const geo = seatGeometry();
    const who = new Float32Array(places.length * 4);
    const uniforms = { uTime: this.seatTime, uMood: this.seatMood };
    const mat = new MeshLambertMaterial({ vertexColors: true });
    mat.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, uniforms);
      s.vertexShader = s.vertexShader
        .replace(
          '#include <common>',
          `#include <common>
attribute float aSway;
attribute vec4 iWho; // a throw, the visitors' (1) or the city's (0), where round the ground
uniform float uTime;
uniform vec3 uMood;`,
        )
        .replace(
          '#include <color_vertex>',
          'vColor = vec4(color, 1.0);\nif (aSway < 0.5) vColor.rgb *= instanceColor.rgb;\nelse vColor.rgb *= 0.55 + 0.6 * fract(iWho.x * 5.3);',
        )
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
float mood = mix(uMood.x, uMood.y, iWho.y);
float jump = mood * abs(sin(uTime * 7.5 + iWho.x * 6.28)) * 0.75;
float wave = uMood.z < -4.0 ? 9.0 : abs(atan(sin(iWho.z - uMood.z), cos(iWho.z - uMood.z)));
jump = max(jump, 0.95 * smoothstep(0.34, 0.0, wave));
transformed.y += jump;`,
        );
    };
    mat.customProgramCacheKey = () => 'match-stands';
    const mesh = new InstancedMesh(geo, mat, places.length);
    const { home, trim, away, awayTrim } = g.shirts;
    for (const [i, p] of places.entries()) {
      const at = this.onGround(g, p.x, p.z, p.y);
      const facing = Math.atan2(-p.z, -p.x);
      this.q.setFromAxisAngle(this.up, g.yaw - facing);
      this.m.compose(this.p.set(at.x, at.y, at.z), this.q, this.s.setScalar(LARGE));
      mesh.setMatrixAt(i, this.m);
      const own = hash2(i, 21, g.m.kickOff);
      const d = Math.atan2(Math.sin(p.a - AWAY.from), Math.cos(p.a - AWAY.from));
      const theirs = Math.abs(d) < AWAY.wide / 2;
      const plain = SHIRTS[Math.floor(hash2(i, 22, 1) * SHIRTS.length)]!;
      const c = theirs ? (own < 0.75 ? away : awayTrim) : own < 0.62 ? home : own < 0.8 ? trim : plain;
      mesh.setColorAt(i, c);
      who.set([own, theirs ? 1 : 0, p.a, 0], i * 4);
    }
    geo.setAttribute('iWho', new InstancedBufferAttribute(who, 4));
    mesh.frustumCulled = false;
    mesh.name = 'match-stands';
    mesh.count = 0;
    this.seats = mesh;
    this.group.add(mesh);
  }

  private stand(
    g: Ground,
    share: number,
    t: number,
    show: number,
    seen: boolean,
    still: boolean,
    line: Scoreline,
  ): void {
    const mesh = this.seats;
    if (!mesh) return;
    const { m } = g;
    this.stands = mesh.count = seen ? Math.round(mesh.instanceMatrix.count * Math.min(1, share)) : 0;
    mesh.visible = mesh.count > 0;
    this.seatTime.value = show;
    const joy = (goals: readonly number[]) => {
      let best = 0;
      const since = t - m.kickOff;
      for (const x of goals) if (since >= x) best = Math.max(best, 1 - smooth(4, 16, since - x));
      return best;
    };
    let [ours, theirs] = [joy(m.home), joy(m.away)];
    if (line.phase === 'over') {
      const by = line.home - line.away || (m.pens ? m.pens[0] - m.pens[1] : 0);
      const after = 1 - smooth(8, m.won ? 100 : 40, t - m.until);
      if (by > 0) ours = Math.max(ours, after);
      if (by < 0) theirs = Math.max(theirs, after);
    }
    // Now and then, when nothing much is happening, a wave goes round.
    const minute = t - m.kickOff;
    const lap = (minute - 22) / 9;
    const lap2 = (minute - 84) / 9;
    const wave = [lap, lap2].find((x) => x >= 0 && x < 2);
    if (still) this.seatMood.value.set(0, 0, -9);
    else this.seatMood.value.set(ours, theirs, wave === undefined ? -9 : wave * Math.PI * 2);
  }

  /** Two elevens and somebody with a whistle, all after the same ball. */
  private play(g: Ground, t: number, show: number, still: boolean): void {
    const { m } = g;
    const { ball } = this;
    ballAt(m, t, ball);
    const ends = t - m.kickOff < LEAGUE.half ? 1 : -1;
    const { home, trim, away, awayTrim } = g.shirts;
    const put = (x: number, z: number, i: number, shirt: Color, scarf: Color) => {
      const near = Math.hypot(ball.x - x, ball.z - z);
      const face = Math.atan2(ball.z - z, ball.x - x);
      const p = this.onGround(g, x, z, PITCH.y);
      const run = still ? 0 : Math.abs(Math.sin(show * 9 + i)) * 0.12;
      this.crowd.add(p.x, p.y, p.z, g.yaw - face, shirt, near < 12 ? run : run * 0.4, LARGE, 0, scarf);
    };
    for (const [side, shirt, scarf] of [
      [ends, home, trim],
      [-ends, away, awayTrim],
    ] as const)
      for (const [i, [px, pz]] of SHAPE.entries()) {
        const hx = px * PITCH.x * side;
        const hz = pz * PITCH.z * side;
        const d = Math.hypot(ball.x - hx, ball.z - hz);
        const pull = i === 0 ? 0.12 : 0.24 + 0.62 * Math.exp((-d * d) / 170);
        const own = i * 1.7 + (side > 0 ? 0 : 3);
        // (Never two in one place, however good the ball.)
        const x = hx + (ball.x - hx) * pull + Math.sin(t * 0.13 + own) * 1.5 + Math.cos(own * 2.4) * 1.1;
        const z = hz + (ball.z - hz) * pull + Math.cos(t * 0.11 + own * 2) * 1.5 + Math.sin(own * 2.4) * 1.1;
        put(
          Math.max(-PITCH.x, Math.min(PITCH.x, x)),
          Math.max(-PITCH.z, Math.min(PITCH.z, z)),
          i,
          shirt,
          scarf,
        );
      }
    put(
      ball.x * 0.7 + 5 * Math.sin(t * 0.07),
      ball.z * 0.6 + 6 * Math.cos(t * 0.05),
      40,
      SHIRTS[7]!,
      SHIRTS[7]!,
    );
    const b = this.onGround(g, ball.x, ball.z, PITCH.y - 0.85 + ball.up);
    // (The ball is a person's head from far enough off; here it is one kept small and white.)
    this.crowd.add(b.x, b.y, b.z, show * 6, SHIRTS[6]!, 0, 0.62, 0, SHIRTS[6]!);
  }

  /** Down the street with their flags, in at the gates before it and out of them after. */
  private supporters(g: Ground, t: number, still: boolean, quality: FestivalQuality): void {
    const st = g.street;
    const { m, shirts } = g;
    if (!st) return;
    const out = t > m.until;
    const most = Math.min(200, Math.round(quality.crowd * 0.55));
    const busy = out
      ? 1 - smooth(m.until + EMPTY * 0.55, m.until + EMPTY, t)
      : t < m.kickOff
        ? smooth(m.kickOff - OPENS - 40, m.kickOff - OPENS + 10, t) *
          (1 - 0.85 * smooth(m.kickOff - 14, m.kickOff + 4, t))
        : 0.14;
    const n = Math.round(most * busy);
    // Whatever was on the street when it closed, or may still use it, is let through.
    const through: number[] = [];
    for (const v of this.flow?.movers ?? []) {
      const l = v.gone ? undefined : v.legs[v.leg];
      if (l?.seg === st.seg) through.push(l.s0 + Math.sign(l.s1 - l.s0) * v.t);
    }
    for (let i = 0; i < n; i++) {
      const r = (k: number) => hash2(i, k, m.kickOff);
      const theirs = r(1) < 0.2;
      const shirt = theirs ? shirts.away : r(2) < 0.72 ? shirts.home : shirts.trim;
      const scarf = theirs ? shirts.awayTrim : shirts.trim;
      const s0 = st.from + (st.to - st.from) * r(3);
      let v0 = (r(4) * 2 - 1) * (st.half - 2);
      for (const s of through) {
        const near = Math.abs(s - s0);
        if (near < 15) v0 += (Math.sign(v0 || 1) * (st.half + 0.9) - v0) * smooth(15, 8, near);
      }
      const gate = GATES[Math.floor(r(5) * 4)]!;
      const far = onStreet(this.world, st, s0, v0);
      const door = this.onGround(g, gate + (r(6) - 0.5) * 4, FRONT - 1, 0.1);
      const d = Math.hypot(door.x - far.x, door.z - far.z);
      const pace = PACE * (0.6 + 0.5 * r(7));
      const stay = 20 + 60 * r(8);
      const round = stay + d / pace;
      const at = ((t + r(9) * round) % round) - stay;
      let x = far.x;
      let z = far.z;
      let { y } = far;
      let yaw = r(10) * 6.28 + (still ? 0 : Math.sin(t * 0.06 + i) * 0.5);
      let size = 0.95 + r(11) * 0.12;
      let up = still ? 0 : Math.abs(Math.sin(t * 0.9 + i * 1.7)) * (r(12) < 0.4 ? 0.14 : 0.03);
      if (at > 0) {
        const k = Math.min(1, (at * pace) / d);
        const u = out ? 1 - k : k;
        x += (door.x - x) * u;
        z += (door.z - z) * u;
        // Up off the road and over the pavement as they cross it.
        y += (door.y - y) * u + (u > 0.12 && u < 0.6 ? 0.12 : 0);
        const face = Math.atan2(door.z - far.z, door.x - far.x) + (out ? Math.PI : 0);
        yaw = -face;
        up *= 0.5;
        // Through the gate, and gone.
        size *= smooth(0, 0.05, 1 - u);
      }
      if (size < 0.05) continue;
      this.crowd.add(x, y, z, yaw, shirt, up, size, 0, scarf);
      if (i % 9 === 0 && size > 0.8) this.crowd.flag(x, y + up, z, yaw + 2.6, shirt, scarf);
    }
  }

  /** Is the board over this place on the picture (in -1 to 1 each way)? Nothing else is written across it. */
  boardOver(nx: number, ny: number, camera: Camera): boolean {
    const board = this.board?.sprite;
    return !!board?.visible && this.signs.visible && signOver(board, nx, ny, camera);
  }

  /** The score, on a board over the far side of the ground. */
  private score(g: Ground, line: Scoreline, seen: boolean, f: LifeFrame): void {
    if (!seen) {
      if (this.board) this.board.sprite.visible = false;
      return;
    }
    if (!this.board) {
      // (No page, no board: the tests' and the headless tools'.)
      if (typeof document === 'undefined') return;
      const canvas = document.createElement('canvas');
      canvas.width = 640;
      canvas.height = 176;
      const tex = new CanvasTexture(canvas);
      tex.colorSpace = SRGBColorSpace;
      const sprite = new Sprite(
        new SpriteMaterial({ map: tex, transparent: true, depthWrite: false, fog: false }),
      );
      sprite.renderOrder = 8;
      sprite.name = 'match-score';
      this.signs.add(sprite);
      this.board = { sprite, canvas, tex, said: '' };
    }
    const b = this.board;
    b.sprite.visible = true;
    // Over the far side, whichever that is from here, so the play is never behind it.
    const dx = g.x - f.camera.position.x;
    const dz = g.z - f.camera.position.z;
    const d = Math.hypot(dx, dz) || 1;
    const top = { x: g.x + (dx / d) * 46, y: g.y + 30, z: g.z + (dz / d) * 46 };
    // About the same on screen from near or far, so it can be read, but never bigger than the ground.
    const wide = Math.max(34, Math.min(96, f.distance * 0.16));
    b.sprite.position.set(top.x, top.y + wide * 0.14, top.z);
    b.sprite.scale.set(wide, wide * 0.275, 1);
    const { m } = g;
    const when =
      line.phase === 'before'
        ? m.final
          ? FINAL_NAMES[m.final]
          : 'Kick-off soon'
        : line.phase === 'break'
          ? 'Half time'
          : line.phase === 'over'
            ? line.pens
              ? `${line.pens[0]}–${line.pens[1]} on penalties`
              : 'Full time'
            : matchClock(line);
    const said = `${g.home.name}|${g.away.name}|${line.home}|${line.away}|${when}`;
    if (said === b.said) return;
    b.said = said;
    drawBoard(b.canvas, g.home, g.away, line.phase === 'before' ? null : [line.home, line.away], when);
    b.tex.needsUpdate = true;
  }

  /** The whistle, the roar and the groan, for whoever is near enough to hear them. */
  private hear(m: MatchSummary, t: number, away: number, f: LifeFrame): void {
    const from = this.was;
    this.was = t;
    if (!(t > from) || t - from > 30 || away > HEARD || f.distance > 700) return;
    const passed = (x: number) => x > from && x <= t;
    const goal = (x: number) => passed(m.kickOff + x);
    const { half } = LEAGUE;
    if (m.home.some(goal)) this.onSound?.('matchCheer');
    else if (m.away.some(goal)) this.onSound?.('matchGroan');
    if (passed(m.kickOff) || passed(m.kickOff + half) || passed(m.kickOff + half + LEAGUE.break))
      this.onSound?.('matchWhistle');
    if (passed(m.kickOff + 2 * half + LEAGUE.break)) {
      this.onSound?.('matchWhistle');
      if (m.home.length > m.away.length || (m.pens && m.pens[0] > m.pens[1])) this.onSound?.('matchCheer');
    }
    if (t > m.kickOff - 60 && t < m.until && this.calm.moving && f.time > this.murmur) {
      this.murmur = f.time + 4.6;
      this.onSound?.('matchCrowd');
    }
  }
}

/** Is a sign that always faces the camera (at `position`, `scale` metres across and up) over a place on the picture? */
export function signOver(
  sign: { position: Vector3; scale: Vector3 },
  nx: number,
  ny: number,
  camera: Camera,
): boolean {
  const at = sign.position.clone().applyMatrix4(camera.matrixWorldInverse);
  if (at.z >= 0) return false;
  const e = camera.projectionMatrix.elements;
  const half = { x: (sign.scale.x * e[0]!) / 2 / -at.z, y: (sign.scale.y * e[5]!) / 2 / -at.z };
  at.applyMatrix4(camera.projectionMatrix);
  return Math.abs(nx - at.x) < half.x && Math.abs(ny - at.y) < half.y;
}

/** The board: each club in its colours, the score between them, and how far it has got underneath. */
function drawBoard(
  canvas: HTMLCanvasElement,
  home: Club,
  away: Club,
  score: [number, number] | null,
  when: string,
): void {
  const c = canvas.getContext('2d');
  if (!c) return;
  const { width: w, height: h } = canvas;
  c.clearRect(0, 0, w, h);
  const font = (px: number, bold = 800) =>
    `${bold} ${px}px 'Nunito', 'Avenir Next Rounded', 'Avenir Next', system-ui, sans-serif`;
  c.fillStyle = 'rgba(28, 34, 46, 0.94)';
  c.beginPath();
  c.roundRect(4, 4, w - 8, h - 8, 26);
  c.fill();
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  const side = (club: Club, x: number) => {
    c.save();
    c.beginPath();
    c.roundRect(x, 18, 232, 86, 16);
    c.clip();
    c.fillStyle = club.shirt;
    c.fillRect(x, 18, 232, 86);
    c.fillStyle = club.trim;
    c.fillRect(x, 92, 232, 12);
    c.restore();
    c.fillStyle = club.trim === '#ffffff' ? '#ffffff' : '#20242c';
    // The town over the club, as large as fits.
    const cut = club.name.lastIndexOf(' ');
    const [town, name] = [club.name.slice(0, cut), club.name.slice(cut + 1)];
    let px = 36;
    c.font = font(px);
    while (px > 18 && c.measureText(town).width > 212) c.font = font(--px);
    c.fillText(town, x + 116, 44);
    c.font = font(24, 700);
    c.fillText(name, x + 116, 75);
  };
  side(home, 20);
  side(away, w - 252);
  c.fillStyle = '#ffffff';
  c.font = font(score ? 62 : 44);
  c.fillText(score ? `${score[0]}–${score[1]}` : 'v', w / 2, 62);
  c.font = font(34, 700);
  c.fillStyle = '#ffd25e';
  c.fillText(when, w / 2, 138);
}

/** A merged lot of things as a mesh that stands still. */
class MeshOf extends Mesh {
  constructor(m: Merger) {
    super(m.build(), new MeshLambertMaterial({ vertexColors: true }));
    this.castShadow = true;
    this.receiveShadow = true;
    this.name = 'match-stalls';
  }
}
