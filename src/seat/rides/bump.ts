import { BEATS, DODGE, Driven, HOLDS, OFF, pushedBy, WAY, type Drivers, type Wheel } from './wheels';

/**
 * The dodgems (docs/plans/theme-park.md): nine cars, everybody's hats, and what a bump does. Reckoned in steps of a fortieth
 * of a second from nothing but the way each thumb pushed in each tenth (`wheels.ts`), with plus, minus, times, divided by and
 * square roots alone: so it comes to the same on every page, in every browser. What is heard later than it happened is put
 * where it belongs, and all since then is reckoned again. Pure.
 */

/** Steps in a second, how long one is (s), and how many there are to a tenth. */
export { DODGE };
export const RATE = 40;
export const H = 1 / RATE;
export const PER_BEAT = 4;

const GO = DODGE.go * RATE;
const BELL = DODGE.bell * RATE;
const NEST = BELL + RATE;

/** Cars a player may have, all of them, and whose car the last one is. */
export const SEATS = 8;
export const CARS = 9;
export const HEN = 8;
/** Hats each comes in with, and all there are: the first nine are the ones they came in, at the foot of the piles. */
export const EACH = 3;
export const HATS = CARS * EACH;
/**
 * A hat that goes over is in the air for so many tenths before it is settled whose it is: by then a word on an ordinary line
 * has come. (The car that was bumped flies at once.)
 */
export const HATS_LATE = 3;

/** The floor inside its kerb: half its width and depth (m); how far from its middle a car meets another. */
export const FLOOR = { x: 9.75, z: 6.02 } as const;
export const ROUND = 0.98;

/** Metres a second, and by how much a guest, a tall pile and a hand on the hats slow one down. */
const PACE = { most: 4, guest: 0.78, light: 1.08, each: 0.022, least: 0.86, off: 0.5, holds: 0.5 };
/** How fast it gets there, how fast it brakes (m/s²), how well its wheels hold it from sliding sideways (1/s). */
const PULL = { up: 7, down: 9, grip: 6, dazed: 0.9, rolls: 1.6 };
/** The furthest it turns in a step: 4.4 radians a second. (Its cosine and sine, worked out beforehand.) */
const TURNS = { c: 0.9939560979566968, s: 0.10977830083717481 };
/** A nose is what points at the other to within 50 degrees; a bump is one that closes at this speed (m/s). */
const NOSE = 0.64;
const HARD = 1.1;
/** Both noses straighter than that (to within 35 degrees), and both come on like this (m/s): nose to nose. */
const BOTH = { nose: 0.82, comes: 1.4 };
/** How they fly apart (m/s at the least, and share of how they came); so much further where the hats were held. */
const FLIES = { least: 2.7, share: 0.85, held: 1.8 };
/** Steps: nobody steers after a bump, for whoever did it and whoever got it; no second hat, and no second swap. */
const DAZED = { by: 8, of: 20, both: 17 };
const SAFE = 60;
const SWAPPED = 80;
/** A hand on the hats: so much more tired with every step, and so much less. (Two seconds; four.) */
const TIRES = 1 / (2 * RATE);
const RESTS = 1 / (4 * RATE);

// What is known of a car, one number after another.
const [X, Z, VX, VZ, NX, NZ, SPIN, SAFE_TILL, DAZED_TILL, SWAP_TILL, TIRED, SPENT, HELD, AX, AZ, N, SINCE] = [
  0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16,
];
const EACH_CAR = 17;
const PILES = CARS * EACH_CAR;
const ALL = PILES + CARS * HATS;

/** Something that happened: at which step, who ran into whom. `hat`: which one went over. */
export interface Knock {
  tick: number;
  /** `bonk`: only that; `hat`: a hat went over; `swap`: nose to nose; `held`: the hats were held; `bare`: none was left. */
  what: 'bonk' | 'hat' | 'swap' | 'held' | 'bare';
  by: number;
  of: number;
  hat: number;
  /** Where (m), and how hard (m/s). */
  x: number;
  z: number;
  hard: number;
}

/** A car as it is drawn. */
export interface Seen {
  x: number;
  z: number;
  /** The way its nose points (a step of one metre), and how it goes (m/s). */
  nx: number;
  nz: number;
  vx: number;
  vz: number;
  /** Whirled about by a bump just now; a hand on the hats; how tired that arm is (0 to 1), and is it worn out? */
  dazed: boolean;
  holds: boolean;
  tired: number;
  spent: boolean;
  /** What their thumb does (`wheels.ts`); below 0: a guest drives, and `OFF` once the power is. */
  does: number;
}

/** Every so many tenths how it stood is kept for the whole round; the last few, all of them. */
const KEEPS = { every: 10, last: 40 };

const start = (): Float64Array => {
  const s = new Float64Array(ALL);
  for (let i = 0; i < CARS; i++) {
    const c = i * EACH_CAR;
    // Round the floor, all the same way, friends never next to each other.
    const [wx, wz] = WAY[STANDS[i]!]!;
    s[c + X] = wx * (FLOOR.x - 1.9);
    s[c + Z] = wz * (FLOOR.z - 1.5);
    const long = Math.sqrt(wx * wx * 0.4 + wz * wz * 2.5);
    s[c + NX] = s[c + AX] = (-wz * 1.5811388300841898) / long;
    s[c + NZ] = s[c + AZ] = (wx * 0.6324555320336759) / long;
    s[c + N] = EACH;
    for (let k = 0; k < EACH; k++) s[PILES + i * HATS + k] = i + k * CARS;
  }
  return s;
};
/** Which of the ways round the floor each car stands at. */
const STANDS = [24, 10, 3, 17, 27, 13, 7, 20, 30] as const;

export class Bump {
  /** Everything there is to know, after step `n`. */
  private s = start();
  private was = new Float64Array(CARS * 4);
  n = 0;
  /** What happened (the same on every page once all is heard), and how many steps were reckoned again. */
  readonly done: Knock[] = [];
  redone = 0;
  /** What everybody did in every tenth, as it was reckoned with. */
  private readonly used = new Int8Array(CARS * BEATS);
  /** Whoever has driven each car in this round, and how much of what they did was known then. */
  private wheels: (readonly Wheel[])[] = Array.from({ length: SEATS }, () => []);
  private seen: number[][] = Array.from({ length: SEATS }, () => []);
  private marks = new Map<number, Float64Array>();

  constructor() {
    this.again();
  }

  /** Another round. */
  again(): void {
    this.s = start();
    this.n = 0;
    this.done.length = 0;
    this.marks.clear();
    this.seen = Array.from({ length: SEATS }, () => []);
    this.wheels.fill([]);
    this.mark();
    this.before();
  }

  /** To `t` seconds into the round, with these at the wheel, by their seats: whoever has had it in this round. */
  to(t: number, wheels: Drivers): void {
    const from = this.changed(wheels);
    if (from <= this.n) this.back(from);
    const till = Math.floor(Math.max(0, Math.min(t, DODGE.seconds)) * RATE + 1e-6);
    while (this.n < till) this.step();
    this.part = Math.max(0, Math.min(1, t * RATE - this.n));
  }
  private part = 0;

  /** From which step on it is something else than was thought. */
  private changed(wheels: Drivers): number {
    let from = Infinity;
    const beats = Math.min(BEATS, Math.ceil((this.n - GO) / PER_BEAT));
    for (let i = 0; i < SEATS; i++) {
      const all = wheels.get(i) ?? [];
      const was = this.wheels[i]!;
      const seen = this.seen[i]!;
      const same = all.length === was.length && all.every((w, k) => w === was[k]);
      if (same && all.every((w, k) => w.version === seen[k])) continue;
      // (Only what is new of it can make a difference, and what comes after that.)
      const first = same ? Math.min(...all.map((w, k) => w.since(seen[k]!))) : 0;
      this.wheels[i] = [...all];
      this.seen[i] = all.map((w) => w.version);
      for (let b = first; b < beats; b++)
        if (pushedBy(all, b) !== this.used[i * BEATS + b]) {
          from = Math.min(from, GO + b * PER_BEAT + 1);
          break;
        }
    }
    return from;
  }

  /** Back to before that step. */
  private back(step: number): void {
    let at = 0;
    for (const n of this.marks.keys()) if (n < step) at = Math.max(at, n);
    for (const n of this.marks.keys()) if (n > at) this.marks.delete(n);
    this.redone += this.n - at;
    this.s = this.marks.get(at)!.slice();
    this.n = at;
    const { done } = this;
    while (done.length && done.at(-1)!.tick > at) done.pop();
  }
  private mark(): void {
    this.marks.set(this.n, this.s.slice());
    const old = this.n - KEEPS.last * PER_BEAT;
    if (old > 0 && old % (KEEPS.every * PER_BEAT)) this.marks.delete(old);
  }
  private before(): void {
    const { s, was } = this;
    for (let i = 0; i < CARS; i++) {
      const c = i * EACH_CAR;
      was[i * 4] = s[c + X]!;
      was[i * 4 + 1] = s[c + Z]!;
      was[i * 4 + 2] = s[c + NX]!;
      was[i * 4 + 3] = s[c + NZ]!;
    }
  }

  // ---- a step

  private step(): void {
    this.before();
    const n = ++this.n;
    const on = n > GO && n <= BELL;
    const beat = Math.floor((n - 1 - GO) / PER_BEAT);
    if (on && (n - 1 - GO) % PER_BEAT === 0)
      for (let i = 0; i < CARS; i++) {
        const v = i < SEATS ? pushedBy(this.wheels[i]!, beat) : -1;
        this.used[i * BEATS + beat] = v;
        if (v < 0) this.aims(i, n);
      }
    for (let i = 0; i < CARS; i++) this.drives(i, n, on ? this.used[i * BEATS + beat]! : null);
    for (let i = 0; i < CARS; i++) for (let j = i + 1; j < CARS; j++) this.meets(i, j, n, on);
    for (let i = 0; i < CARS; i++) this.kerb(i * EACH_CAR);
    if (n % PER_BEAT === 0) this.mark();
  }

  /** `does`: which way they push (`wheels.ts`), below 0 a guest, who has made up their mind; null: there is no power. */
  private drives(i: number, n: number, does: number | null): void {
    const { s } = this;
    const c = i * EACH_CAR;
    const guest = does !== null && does < 0;
    const dazed = n < s[c + DAZED_TILL]!;
    // Their arm.
    const wants = does !== null && does >= HOLDS;
    const holds = wants && !s[c + SPENT]!;
    s[c + HELD] = holds ? 1 : 0;
    if (holds) {
      s[c + TIRED] = s[c + TIRED]! + TIRES;
      if (s[c + TIRED]! >= 1) s[c + SPENT] = 1;
    } else {
      s[c + TIRED] = Math.max(0, s[c + TIRED]! - RESTS);
      if (!s[c + TIRED]!) s[c + SPENT] = 0;
    }
    let [nx, nz, vx, vz] = [s[c + NX]!, s[c + NZ]!, s[c + VX]!, s[c + VZ]!];
    if (dazed) {
      // It whirls round, and goes where it was knocked.
      [nx, nz] = turned(nx, nz, s[c + SPIN]!);
      s[c + SPIN] = s[c + SPIN]! * 0.94;
      const k = 1 - PULL.dazed * H;
      vx *= k;
      vz *= k;
    } else {
      let most = 0;
      if (does !== null) {
        const way = guest ? OFF : does & 31;
        let [ax, az] = guest ? [s[c + AX]!, s[c + AZ]!] : way ? WAY[way - 1]! : [nx, nz];
        // Up against the kerb it goes along it.
        const [ex, ez] = [FLOOR.x - ROUND - 0.02, FLOOR.z - ROUND - 0.02];
        if (s[c + X]! * ax > 0 && (s[c + X]! >= ex || s[c + X]! <= -ex)) ax = 0;
        if (s[c + Z]! * az > 0 && (s[c + Z]! >= ez || s[c + Z]! <= -ez)) az = 0;
        const long = Math.sqrt(ax * ax + az * az);
        // (Straight into it: to whichever side the nose is already.)
        if (long < 0.25) {
          if (ax === 0) [ax, az] = [0, nz < 0 ? -1 : 1];
          if (az === 0) [ax, az] = [nx < 0 ? -1 : 1, 0];
        } else [ax, az] = [ax / long, az / long];
        const cos = nx * ax + nz * az;
        const sin = nx * az - nz * ax;
        if (cos > TURNS.c) [nx, nz] = [ax, az];
        else [nx, nz] = turnedBy(nx, nz, TURNS.c, sin < 0 ? -TURNS.s : TURNS.s);
        const light = Math.max(PACE.least, PACE.light - PACE.each * s[c + N]!);
        most = PACE.most * light * (guest ? PACE.guest : way ? 1 : PACE.off) * (holds ? PACE.holds : 1);
        // (Slower in a tight turn, or it would slide by.)
        most *= 0.45 + 0.55 * Math.max(0, cos);
      }
      const along = vx * nx + vz * nz;
      const [sx, sz] = [vx - along * nx, vz - along * nz];
      const brakes = does === null ? PULL.rolls : PULL.down;
      const goes = along + Math.max(-brakes * H, Math.min(PULL.up * H, most - along));
      const slides = 1 - PULL.grip * H;
      vx = goes * nx + sx * slides;
      vz = goes * nz + sz * slides;
    }
    s[c + NX] = nx;
    s[c + NZ] = nz;
    s[c + VX] = vx;
    s[c + VZ] = vz;
    s[c + X] = s[c + X]! + vx * H;
    s[c + Z] = s[c + Z]! + vz * H;
  }

  /** Off the kerb again. */
  private kerb(c: number): void {
    const { s } = this;
    for (const [at, v, most] of [
      [X, VX, FLOOR.x - ROUND],
      [Z, VZ, FLOOR.z - ROUND],
    ] as const) {
      const p = s[c + at]!;
      if (p <= most && p >= -most) continue;
      s[c + at] = p > 0 ? most : -most;
      if (s[c + v]! * p > 0) s[c + v] = s[c + v]! * -0.4;
    }
  }

  /** Two of them, and what comes of it if they touch. */
  private meets(i: number, j: number, n: number, on: boolean): void {
    const { s } = this;
    const [a, b] = [i * EACH_CAR, j * EACH_CAR];
    let nx = s[b + X]! - s[a + X]!;
    let nz = s[b + Z]! - s[a + Z]!;
    const far = nx * nx + nz * nz;
    if (far >= 4 * ROUND * ROUND) return;
    const d = Math.sqrt(far);
    if (d > 1e-6) [nx, nz] = [nx / d, nz / d];
    else [nx, nz] = [1, 0];
    const deep = (2 * ROUND - d) / 2;
    s[a + X] = s[a + X]! - nx * deep;
    s[a + Z] = s[a + Z]! - nz * deep;
    s[b + X] = s[b + X]! + nx * deep;
    s[b + Z] = s[b + Z]! + nz * deep;
    // How fast each comes at the other, and is it with their nose?
    const by = s[a + VX]! * nx + s[a + VZ]! * nz;
    const of = -(s[b + VX]! * nx + s[b + VZ]! * nz);
    const closing = by + of;
    if (closing <= 0) return;
    const straightA = s[a + NX]! * nx + s[a + NZ]! * nz;
    const straightB = -(s[b + NX]! * nx + s[b + NZ]! * nz);
    const [noseA, noseB] = [straightA > NOSE, straightB > NOSE];
    if (closing < HARD || !on) {
      const push = closing * 0.75;
      s[a + VX] = s[a + VX]! - nx * push;
      s[a + VZ] = s[a + VZ]! - nz * push;
      s[b + VX] = s[b + VX]! + nx * push;
      s[b + VZ] = s[b + VZ]! + nz * push;
      return;
    }
    const nose = straightA > BOTH.nose && straightB > BOTH.nose && by > BOTH.comes && of > BOTH.comes;
    // (Both noses, but not like that: it is the quicker who did it.)
    const first = noseA && (!noseB || by >= of);
    const [who, whom] = first || (!noseB && by >= of) ? [i, j] : [j, i];
    const hits = noseA || noseB;
    let what: Knock['what'] = 'bonk';
    let hat = -1;
    if (nose) {
      const held = s[a + HELD]! || s[b + HELD]!;
      if (held) what = 'held';
      else if (n >= s[a + SWAP_TILL]! && n >= s[b + SWAP_TILL]!) {
        this.swap(i, j, n);
        s[a + SWAP_TILL] = s[b + SWAP_TILL] = n + SWAPPED;
        s[a + SAFE_TILL] = s[b + SAFE_TILL] = n + SAFE;
        what = 'swap';
      }
    } else if (hits) {
      const [p, q] = [who * EACH_CAR, whom * EACH_CAR];
      if (s[q + HELD]!) what = 'held';
      else if (n >= s[q + SAFE_TILL]!) {
        if (s[q + N]!) {
          hat = this.takes(p, q, who, whom, n);
          s[q + SAFE_TILL] = n + SAFE;
          what = 'hat';
        } else what = 'bare';
      }
    }
    const flies = Math.max(FLIES.least, closing * FLIES.share);
    const push = (closing + flies) / 2;
    // (Whoever ran into somebody who held on to their hats comes off worst.)
    const [ka, kb] = what === 'held' && !nose ? (who === i ? [FLIES.held, 0.5] : [0.5, FLIES.held]) : [1, 1];
    const turnA = s[a + NX]! * nz - s[a + NZ]! * nx;
    const turnB = s[b + NX]! * nz - s[b + NZ]! * nx;
    s[a + VX] = s[a + VX]! - nx * push * ka;
    s[a + VZ] = s[a + VZ]! - nz * push * ka;
    s[b + VX] = s[b + VX]! + nx * push * kb;
    s[b + VZ] = s[b + VZ]! + nz * push * kb;
    const [da, db] = nose
      ? [DAZED.both, DAZED.both]
      : who === i
        ? [DAZED.by, DAZED.of]
        : [DAZED.of, DAZED.by];
    s[a + DAZED_TILL] = n + da;
    s[b + DAZED_TILL] = n + db;
    s[a + SPIN] = (turnA < 0 ? 1 : -1) * (nose ? 0.1 : who === i ? 0.03 : 0.16);
    s[b + SPIN] = (turnB < 0 ? -1 : 1) * (nose ? 0.1 : who === j ? 0.03 : 0.16);
    const [x, z] = [s[a + X]! + nx * ROUND, s[a + Z]! + nz * ROUND];
    this.done.push({ tick: n, what, by: who, of: whom, hat, x, z, hard: closing });
  }

  private takes(p: number, q: number, who: number, whom: number, n: number): number {
    const { s } = this;
    const left = s[q + N]! - 1;
    const hat = s[PILES + whom * HATS + left]!;
    s[q + N] = left;
    s[PILES + who * HATS + s[p + N]!] = hat;
    s[p + N] = s[p + N]! + 1;
    s[p + SINCE] = s[q + SINCE] = n;
    return hat;
  }
  private swap(i: number, j: number, n: number): void {
    const { s } = this;
    const [p, q] = [PILES + i * HATS, PILES + j * HATS];
    for (let k = 0; k < HATS; k++) [s[p + k], s[q + k]] = [s[q + k]!, s[p + k]!];
    const [a, b] = [i * EACH_CAR, j * EACH_CAR];
    // (As many for as many: they have had that many since they had it before.)
    if (s[a + N] !== s[b + N]) s[a + SINCE] = s[b + SINCE] = n;
    [s[a + N], s[b + N]] = [s[b + N]!, s[a + N]!];
  }

  // ---- the guests

  /** Where a guest wants to go, once in every tenth: each in their own way, and none of them well. */
  private aims(i: number, n: number): void {
    const { s } = this;
    const c = i * EACH_CAR;
    const [x, z] = [s[c + X]!, s[c + Z]!];
    const how = i === HEN ? 'nest' : HOWS[i % HOWS.length]!;
    let [ax, az] = [s[c + AX]!, s[c + AZ]!];
    // (One who has just been knocked about has to look where they are.)
    if (how === 'straight') {
      const wall =
        (ax * x > 0 && x * x > (FLOOR.x - 1.7) * (FLOOR.x - 1.7)) ||
        (az * z > 0 && z * z > (FLOOR.z - 1.7) * (FLOOR.z - 1.7));
      if (wall || n < s[c + DAZED_TILL]!) {
        // Off again to the far corner, a little to one side of it.
        const lot = WAY[(i * 7 + Math.floor(n / PER_BEAT) * 3) % WAY.length]!;
        [ax, az] = [-x / FLOOR.x + lot[0] * 0.7, -z / FLOOR.z + lot[1] * 0.7];
      }
    } else if (how === 'round') {
      // Round and round, whoever is in the way.
      [ax, az] = [-z * 1.6 - x * 0.12, x * 0.62 - z * 0.3];
      const out = (x * x) / 43.56 + (z * z) / 12.96;
      if (out < 1) [ax, az] = [ax + x * (1 - out), az + z * (1 - out)];
    } else {
      let best = -1e9;
      let to = -1;
      for (let j = 0; j < CARS; j++) {
        if (j === i || (how !== 'shy' && n < s[j * EACH_CAR + SAFE_TILL]!)) continue;
        const [dx, dz] = [s[j * EACH_CAR + X]! - x, s[j * EACH_CAR + Z]! - z];
        const far = Math.sqrt(dx * dx + dz * dz);
        const hats = s[j * EACH_CAR + N]!;
        const ahead = far > 0 ? (dx * s[c + NX]! + dz * s[c + NZ]!) / far : 0;
        const likes = how === 'nest' ? hats * 2.4 - far * 0.5 : how === 'near' ? ahead * 2 - far + Math.min(1, hats) * 2 : -far; // prettier-ignore
        if (likes > best) [best, to] = [likes, j];
      }
      if (to >= 0) {
        const o = to * EACH_CAR;
        const [dx, dz] = [s[o + X]! - x, s[o + Z]! - z];
        const far = Math.sqrt(dx * dx + dz * dz);
        if (how === 'shy') {
          // Away from whoever is nearest, and never into a corner.
          const k = 1 / Math.max(0.6, far * far);
          [ax, az] = [-dx * k - (x / FLOOR.x) * 0.5, -dz * k - (z / FLOOR.z) * 0.5];
          if (ax * ax + az * az < 0.02) [ax, az] = [-s[c + NZ]!, s[c + NX]!];
        } else {
          const late = Math.min(1, far / 5);
          [ax, az] = [dx + s[o + VX]! * late, dz + s[o + VZ]! * late];
          // The hen looks to one side, then to the other.
          if (how === 'nest' && i === HEN) {
            const w = WAY[Math.floor(n / PER_BEAT) % WAY.length]![1] * 0.55;
            [ax, az] = [ax - az * w, az + ax * w];
          }
        }
      }
    }
    const long = Math.sqrt(ax * ax + az * az);
    if (long > 1e-6) [s[c + AX], s[c + AZ]] = [ax / long, az / long];
  }

  // ---- how it stands

  /** A car at the very moment asked for, between one step and the next. */
  car(i: number, out: Seen): Seen {
    const { s, was, part: k } = this;
    const c = i * EACH_CAR;
    const mix = (at: number, w: number) => was[i * 4 + w]! + (s[c + at]! - was[i * 4 + w]!) * k;
    out.x = mix(X, 0);
    out.z = mix(Z, 1);
    const [nx, nz] = [mix(NX, 2), mix(NZ, 3)];
    const long = Math.sqrt(nx * nx + nz * nz) || 1;
    out.nx = nx / long;
    out.nz = nz / long;
    out.vx = s[c + VX]!;
    out.vz = s[c + VZ]!;
    out.dazed = this.n < s[c + DAZED_TILL]!;
    out.holds = s[c + HELD]! > 0;
    out.tired = s[c + TIRED]!;
    out.spent = s[c + SPENT]! > 0;
    out.does = this.n > GO && this.n <= BELL ? this.used[i * BEATS + Math.floor((this.n - 1 - GO) / PER_BEAT)]! : OFF; // prettier-ignore
    return out;
  }

  /** How many hats somebody has; and which, from the foot of the pile up. `ago`: so many tenths ago. */
  count(i: number, ago = 0): number {
    return this.at(ago)[i * EACH_CAR + N]!;
  }
  pile(i: number, ago = 0): number[] {
    const s = this.at(ago);
    return Array.from(s.subarray(PILES + i * HATS, PILES + i * HATS + s[i * EACH_CAR + N]!));
  }
  /** As it stood at the end of a tenth that long ago. */
  private at(ago: number): Float64Array {
    if (!ago) return this.s;
    return this.marks.get(Math.max(0, (Math.floor(this.n / PER_BEAT) - ago) * PER_BEAT)) ?? this.s;
  }

  /** A car is somewhere else, going that way (tests and pictures). */
  put(i: number, x: number, z: number, nx: number, nz: number, speed = 0): void {
    const { s } = this;
    const c = i * EACH_CAR;
    [s[c + X], s[c + Z], s[c + NX], s[c + NZ]] = [x, z, nx, nz];
    [s[c + AX], s[c + AZ], s[c + VX], s[c + VZ]] = [nx, nz, nx * speed, nz * speed];
    this.before();
    this.mark();
  }

  /**
   * Who has the tallest pile, the hen left out: she is looking for a nest. Of those who have as many a player goes before a
   * guest, then whoever has had that many for longer, and then whoever is nearer to her a second after the bell.
   */
  tallest(): number {
    const s = (this.n > NEST && this.marks.get(NEST)) || this.s;
    const far = (i: number) => {
      const [x, z] = [X, Z].map((k) => s[i * EACH_CAR + k]! - s[HEN * EACH_CAR + k]!) as [number, number];
      return x * x + z * z;
    };
    const since = (i: number) => s[i * EACH_CAR + SINCE]!;
    let best = 0;
    for (let i = 1; i < SEATS; i++) {
      const first =
        this.count(i) - this.count(best) ||
        Number(this.played(i)) - Number(this.played(best)) ||
        since(best) - since(i) ||
        far(best) - far(i);
      if (first > 0) best = i;
    }
    return best;
  }
  /** Has a player been at that wheel in the last ten seconds (of driving)? Else it is one of the park's guests. */
  played(i: number): boolean {
    const till = Math.min(BEATS, Math.ceil((this.n - GO) / PER_BEAT));
    for (let b = Math.max(0, till - 100); b < till; b++) if (this.used[i * BEATS + b]! >= 0) return true;
    return false;
  }

  /** One number for all there is to know: two pages that have the same have the same round. */
  get sum(): number {
    const bytes = new Uint8Array(this.s.buffer);
    let h = 2166136261;
    for (const b of bytes) h = Math.imul(h ^ b, 16777619);
    return h >>> 0;
  }
}

/** How each of the park's guests drives, by their seat. */
const HOWS = ['near', 'round', 'nest', 'straight', 'shy', 'round', 'straight', 'shy'] as const;

const turnedBy = (x: number, z: number, c: number, s: number): [number, number] => {
  const [a, b] = [x * c - z * s, x * s + z * c];
  const long = Math.sqrt(a * a + b * b);
  return [a / long, b / long];
};
/** Round by a small angle (radians), near enough. */
const turned = (x: number, z: number, a: number): [number, number] => turnedBy(x, z, 1 - (a * a) / 2, a);

/** A round as one page plays it: its own thumb, everybody else's as they are heard, and the floor they all drive on. */
export class Dodge {
  readonly bump = new Bump();
  constructor(readonly driven = new Driven()) {}

  /** The floor as it is at the start; whoever drives is asked again. */
  again(): void {
    this.bump.again();
  }

  /**
   * To `t` seconds into the round that `left` then, with everybody else on it; `mine`: the player's own seat (below 0: this
   * page only looks on), and `pushes` what they do now (`pushed`).
   */
  play(t: number, all: Parameters<Driven['take']>[0], left: number, mine = -1, pushes = OFF): void {
    const beat = Math.floor((t - DODGE.go) * 10 + 1e-6);
    const drivers = this.driven.take(all, left, mine);
    if (mine >= 0 && beat >= 0) this.driven.own.push(beat, pushes);
    this.bump.to(t, drivers);
  }
}
