import { DataTexture, FloatType, NearestFilter, RGBAFormat, Vector4 } from 'three';
import type { Turn } from '../models/baked';
import { putTurn } from '../models/turns';
import { hourOfDay, SPEED_TICKS_PER_SECOND, TICKS_PER_HOUR } from '../sim/time';
import type { WeatherKind } from '../data/climate';

/**
 * What turns on the city's buildings (`BakedModel.turns`): wheels, sails, hands and flags. They are turned in the
 * vertex shader, so they cost no draw call and nothing is sent to the GPU while they go round. A vertex that turns
 * says which row of a small table (`TurnTable`) it goes by, in 16 bits that stood empty; the table holds the axle, how
 * fast and how far round; and four clocks are all that changes from frame to frame. Which blocks of buildings hold
 * anything that turns is known, and only they are drawn with the material that looks (`LodMaterials.turning`).
 *
 * All of it is display: nothing here is known to the simulation, nor saved.
 */

// ---- the clocks

/** Machines and wind run at the pace of a city at its usual speed, and hardly faster in one hurried along. */
const QUICKEST = 1.4;
/** Ticks a second at the usual speed. */
const USUAL = SPEED_TICKS_PER_SECOND[1];
/** The clocks start again after this many minutes; every rate goes a whole number of times into it. */
export const ROUND = 60;

export interface TurnClocks {
  /** Minutes that machines have run, and minutes of a good breeze (both start again at `ROUND`). */
  power: number;
  wind: number;
  /** The time of day (hours). */
  hour: number;
  /** The way the wind blows (radians from +x to +z). */
  way: number;
}

/**
 * How hard it blows, for what turns in it: a good breeze is 1. The simulation has no such number (its wind has a
 * direction, and its turbines make more in a storm), so it follows the weather everyone sees, with a slow swell of its
 * own; in thick fog there is none at all.
 */
export function breeze(kind: WeatherKind, strength: number, tick: number): number {
  const [calm, full] = BLOWS[kind];
  const blows = calm + (full - calm) * Math.min(1, Math.max(0, strength));
  const swell = 1 + 0.18 * Math.sin(tick / 97) + 0.12 * Math.sin(tick / 41 + 2);
  return blows < 0.05 ? 0 : blows * swell;
}
/** … in a light spell of each weather, and in a heavy one. */
const BLOWS: Record<WeatherKind, readonly [number, number]> = {
  clear: [0.7, 0.7],
  cloudy: [0.8, 0.95],
  rain: [0.9, 1.1],
  storm: [1.3, 1.7],
  snow: [0.7, 0.9],
  fog: [0.3, 0],
  heat: [0.5, 0.25],
};

/** Runs the clocks by the city's display clock. */
export class TurnTime {
  readonly now: TurnClocks = { power: 0, wind: 0, hour: 12, way: 0 };
  private tick = NaN;
  private began = false;

  /**
   * Once a frame. `tick` the display clock, `dt` the seconds since the last frame, `wind` how hard it blows; `still`:
   * the player asked for less movement, so nothing turns, and clocks go on by the hour. `hour`: the time shown, where
   * that isn't the city's (a photo's).
   */
  frame(tick: number, dt: number, wind: number, way: number, still = false, hour?: number): void {
    const on = Math.max(0, tick - this.tick) || 0;
    this.tick = tick;
    const t = this.now;
    // (Asked to stand still, flags keep to the wind of the first moment.)
    if (!still || !this.began) t.way = way;
    this.began = true;
    if (!still) {
      // (Paused, the ticks stand still; hurried along, they are cut short by the seconds that went by.)
      const minutes = Math.min(on / USUAL, dt * QUICKEST) / 60;
      t.power = (t.power + minutes) % ROUND;
      t.wind = (t.wind + minutes * wind) % ROUND;
    }
    const h = hour ?? hourOfDay(tick);
    t.hour = still ? Math.floor(h) : h;
  }
}

// ---- the table

const TAU = Math.PI * 2;
const TEN_PAST_TEN = 10 + 1 / 6;
/** What a row is driven by, as the shader knows it. */
const BY = { power: 0, wind: 1, hour: 2, vane: 3 } as const;
/** Numbers a row, and rows a line of the texture. */
const ROW = 12;
const LINE = 256;
/** The most rows there can be: a vertex has 16 bits to say which (0: none). */
const MOST = 65535;

/** A row, as it is kept: turned about `at` and `axis` by an angle worked out from a clock. */
export interface TurnRow {
  at: [number, number, number];
  axis: [number, number, number];
  /** The row that carries it (0: none). */
  on: number;
  by: number;
  rate: number;
  phase: number;
  swing: number;
  beat: number;
}

/** How far round a row is (radians, the right-hand way): the shader's own sum. */
export function angleOf(r: TurnRow, t: TurnClocks): number {
  const clock = r.by === BY.power ? t.power : r.by === BY.hour ? t.hour : t.wind;
  const beat = TAU * fract(r.rate * clock + r.beat);
  return r.phase + (r.swing === 0 ? beat : r.swing * Math.sin(beat)) - (r.by === BY.vane ? t.way : 0);
}
const fract = (v: number) => v - Math.floor(v);

/** A steady number from 0 to 1 of two others. */
function hash(a: number, b: number): number {
  let h = Math.imul(a ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 0x7f4a7c15, 0xc2b2ae35);
  h ^= h >>> 15;
  h = Math.imul(h, 0x2c1b3c6d);
  h ^= h >>> 13;
  return (h >>> 0) / 4294967296;
}

/** Where a building stands, for what turns on it (as `appendModel` puts its triangles). */
export interface Standing {
  x: number;
  y: number;
  z: number;
  yaw: number;
  /** Mirrored left to right first. */
  flip?: boolean;
  /** Tells one building from the next, so no two go round in step. */
  seed: number;
}

/** What of a building runs: its machines (and its clocks), and what the wind turns. */
export interface Running {
  power: boolean;
  wind: boolean;
}

interface Block {
  rows: number;
  /** How many hold it: its building, and each mesh that was built with it. */
  held: number;
  turns: readonly Turn[];
  /** Each row's rate when it runs. */
  rates: number[];
  running: Running;
}

/**
 * One row for each thing that turns in the city, in blocks, a building's rows together. A block is kept until its
 * building is gone or changed and no mesh drawn with it is left.
 */
export class TurnTable {
  private rows = new Float32Array(ROW * LINE * 8);
  private blocks = new Map<number, Block>();
  private free = new Map<number, number[]>();
  private next = 1;
  readonly uniforms: TurnUniforms = {
    uTurns: { value: this.texture() },
    uTurnClock: { value: new Vector4() },
  };

  constructor(readonly time = new TurnTime()) {}

  private texture(): DataTexture {
    const t = new DataTexture(
      this.rows,
      (ROW / 4) * LINE,
      this.rows.length / (ROW * LINE),
      RGBAFormat,
      FloatType,
    );
    t.magFilter = t.minFilter = NearestFilter;
    t.needsUpdate = true;
    return t;
  }

  /** Rows for a building's turns, one after another from the number given back (0: there is no room, or it has none). */
  take(turns: readonly Turn[], s: Standing, running: Running): number {
    const n = turns.length;
    if (!n) return 0;
    let base = this.free.get(n)?.pop();
    if (base === undefined) {
      if (this.next + n > MOST) return 0;
      base = this.next;
      this.next += n;
      let size = this.rows.length;
      while (size < this.next * ROW) size *= 2;
      if (size > this.rows.length) {
        const from = this.rows;
        this.rows = new Float32Array(size);
        this.rows.set(from);
        this.uniforms.uTurns.value.dispose();
        this.uniforms.uTurns.value = this.texture();
      }
    }
    const [c, sin] = [Math.cos(s.yaw), Math.sin(s.yaw)];
    const own = (t: Turn) => (t.by === 'power' ? 0 : 1 + t.at[0] * 31 + t.at[1] * 7 + t.at[2] * 17);
    const rates: number[] = [];
    const made: TurnRow[] = [];
    turns.forEach((turn, i) => {
      const t = putTurn(turn, { at: [s.x, s.y, s.z], angle: s.yaw, c, s: sin, flip: s.flip });
      const row: TurnRow = { at: t.at, axis: t.axis, on: t.on ? base + t.on - 1 : 0, by: BY[t.by], rate: 0, phase: 0, swing: t.swing ?? 0, beat: 0 }; // prettier-ignore
      const carrier = t.level && t.on ? made[t.on - 1] : undefined;
      if (carrier) {
        // Turned back by as much as it is carried round.
        row.rate = carrier.swing ? carrier.rate : -carrier.rate;
        row.beat = carrier.swing ? carrier.beat : -carrier.beat;
        row.phase = -carrier.phase;
        row.swing = -carrier.swing;
      } else if (t.by === 'hour') {
        // (Clockwise for whoever its axle looks at.)
        row.rate = -t.rate;
        row.phase = t.rest ?? 0;
      } else {
        // Each building a little quicker or slower than the next and started at another time; a machine's parts keep
        // together, what the wind turns goes as it likes.
        const which = Math.round(own(t));
        const pace = 0.88 + 0.24 * hash(s.seed, which);
        row.rate = Math.round(t.rate * pace * ROUND) / ROUND;
        row.beat = fract(row.rate * ROUND * hash(s.seed ^ 0x5bd1e995, which));
        if (t.by === 'vane') row.phase = t.rest ?? 0;
      }
      made.push(row);
      rates.push(row.rate);
      this.write(base + i, row);
    });
    this.blocks.set(base, { rows: n, held: 1, turns, rates, running: { power: true, wind: true } });
    this.run(base, running);
    this.uniforms.uTurns.value.needsUpdate = true;
    return base;
  }

  /** Another mesh is drawn with these rows. */
  hold(base: number): void {
    const b = this.blocks.get(base);
    if (b) b.held++;
  }

  /** … or no longer, or their building is gone. */
  drop(base: number): void {
    const b = this.blocks.get(base);
    if (!b || --b.held > 0) return;
    this.blocks.delete(base);
    const list = this.free.get(b.rows);
    if (list) list.push(base);
    else this.free.set(b.rows, [base]);
  }

  /** A building's works stop where they are, or go on from there. (A flag flies whatever becomes of its house.) */
  run(base: number, on: Running): void {
    const b = this.blocks.get(base);
    if (!b || (b.running.power === on.power && b.running.wind === on.wind)) return;
    b.turns.forEach((t, i) => {
      const goes = t.by === 'wind' ? on.wind : t.by === 'vane' || on.power;
      const row = this.row(base + i);
      const rate = goes ? b.rates[i]! : 0;
      if (rate === row.rate) return;
      const clock = {
        power: this.time.now.power,
        wind: this.time.now.wind,
        hour: this.time.now.hour,
        vane: 0,
      }[t.by];
      // A clock that goes again tells the time again; anything else goes on from where it is.
      row.beat = t.by === 'hour' && goes ? 0 : fract((row.rate - rate) * clock + row.beat);
      row.rate = rate;
      this.write(base + i, row);
      this.uniforms.uTurns.value.needsUpdate = true;
    });
    b.running = { ...on };
  }

  private write(i: number, r: TurnRow): void {
    this.rows.set([...r.at, r.on, ...r.axis, r.by, r.rate, r.phase, r.swing, r.beat], i * ROW);
  }

  /** A row as the shader reads it (tests, and `run`). */
  row(i: number): TurnRow {
    const [x, y, z, on, a, b, c, by, rate, phase, swing, beat] = this.rows.subarray(i * ROW, (i + 1) * ROW);
    return { at: [x!, y!, z!], axis: [a!, b!, c!], on: on!, by: by!, rate: rate!, phase: phase!, swing: swing!, beat: beat! }; // prettier-ignore
  }

  /** A point and the way it faces, turned as the shader turns them (tests). */
  carry(i: number, p: readonly number[], n: readonly number[]): { p: number[]; n: number[] } {
    let [at, way] = [[...p], [...n]];
    for (let k = 0, row = i; k < 3 && row > 0; k++) {
      const r = this.row(row);
      const a = angleOf(r, this.time.now);
      const about = (v: number[]): number[] => {
        const [c, s] = [Math.cos(a), Math.sin(a)];
        const [x, y, z] = r.axis;
        const d = (x * v[0]! + y * v[1]! + z * v[2]!) * (1 - c);
        return [
          v[0]! * c + (y * v[2]! - z * v[1]!) * s + x * d,
          v[1]! * c + (z * v[0]! - x * v[2]!) * s + y * d,
          v[2]! * c + (x * v[1]! - y * v[0]!) * s + z * d,
        ];
      };
      at = about(at.map((v, j) => v - r.at[j]!)).map((v, j) => v + r.at[j]!);
      way = about(way);
      row = r.on;
    }
    return { p: at, n: way };
  }

  /** Every row given back at once: whatever was drawn with them is written afresh (the builder). */
  clear(): void {
    this.blocks.clear();
    this.free.clear();
    this.next = 1;
  }

  /** Is there anything that turns? */
  get busy(): boolean {
    return this.blocks.size > 0;
  }

  /**
   * The clocks where there is no city, `dt` seconds on: a good breeze, and a clock that starts at ten past ten. `still`:
   * everything as it was made.
   */
  play(dt: number, still = false): void {
    this.alone += still ? 0 : dt * USUAL;
    this.time.frame(
      this.alone,
      dt,
      1,
      Math.PI + 0.3,
      still,
      (TEN_PAST_TEN + this.alone / TICKS_PER_HOUR) % 24,
    );
    if (still) this.time.now.hour = TEN_PAST_TEN;
    this.tell();
  }
  private alone = 0;

  /** Once a frame, after the clocks: the shader has the time. */
  tell(): void {
    const { power, wind, hour, way } = this.time.now;
    this.uniforms.uTurnClock.value.set(power, wind, hour, way);
  }

  /** How many buildings have something that turns, their rows, and what the table takes (bytes). */
  stats(): { blocks: number; rows: number; bytes: number } {
    let rows = 0;
    for (const b of this.blocks.values()) rows += b.rows;
    return { blocks: this.blocks.size, rows, bytes: this.rows.byteLength };
  }
}

export interface TurnUniforms {
  uTurns: { value: DataTexture };
  uTurnClock: { value: Vector4 };
}

/** GLSL: a vertex turned as its row says, then as whatever carries that turns, and so on. Three texture reads a turn. */
export const TURN_GLSL = /* glsl */ `
uniform highp sampler2D uTurns;
uniform vec4 uTurnClock;
void turnVertex(int row, inout vec3 p, inout vec3 n) {
  for (int i = 0; i < 3 && row > 0; i++) {
    ivec2 at = ivec2((row % ${LINE}) * 3, row / ${LINE});
    vec4 hub = texelFetch(uTurns, at, 0);
    vec4 axle = texelFetch(uTurns, at + ivec2(1, 0), 0);
    vec4 goes = texelFetch(uTurns, at + ivec2(2, 0), 0);
    int by = int(axle.w + 0.5);
    float clock = by == ${BY.power} ? uTurnClock.x : by == ${BY.hour} ? uTurnClock.z : uTurnClock.y;
    float beat = 6.283185307179586 * fract(goes.x * clock + goes.w);
    float a = goes.y + (goes.z == 0.0 ? beat : goes.z * sin(beat)) - (by == ${BY.vane} ? uTurnClock.w : 0.0);
    float c = cos(a);
    float s = sin(a);
    vec3 k = axle.xyz;
    vec3 v = p - hub.xyz;
    p = v * c + cross(k, v) * s + k * (dot(k, v) * (1.0 - c)) + hub.xyz;
    n = n * c + cross(k, n) * s + k * (dot(k, n) * (1.0 - c));
    row = int(hub.w + 0.5);
  }
}`;

/** GLSL, for a vertex shader's body: `turnedAt` and `turnedTo`, its `position` and `face` turned if it turns. */
export const TURNED_GLSL = /* glsl */ `
vec3 turnedAt = position;
vec3 turnedTo = face.xyz;
if (paint.a > 0.0 && pane.x == 0.0 && pane.y == 0.0) turnVertex(int(paint.a * 65535.0 + 0.5), turnedAt, turnedTo);
`;
