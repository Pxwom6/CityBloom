/**
 * The ways planes and ships go (M23, the polish round): in over the runway's end, round to a gate and
 * out again the same way for a plane; in from the open water on a curve to lie alongside, and out on
 * another, for a ship. All in ticks of the display clock, eight to a second at 1x.
 */

import type { Lit } from './navLights';

/** Where something is on its way: `h` is its heading (0 along +x, towards -z as it grows), `size` less than 1 as it appears. */
export interface Placed {
  x: number;
  y: number;
  z: number;
  h: number;
  pitch: number;
  size: number;
}

/** A line of points with its corners rounded, and the distance along it to each. */
class Track {
  private xs: number[] = [];
  private zs: number[] = [];
  private at_: number[] = [];

  constructor(points: [number, number][], radius: number) {
    points.forEach((p, i) => {
      const a = points[i - 1];
      const b = points[i + 1];
      if (!a || !b) return this.push(p[0], p[1]);
      const la = Math.hypot(p[0] - a[0], p[1] - a[1]) || 1;
      const lb = Math.hypot(b[0] - p[0], b[1] - p[1]) || 1;
      const r = Math.min(radius, la / 2, lb / 2);
      const s = [p[0] + ((a[0] - p[0]) / la) * r, p[1] + ((a[1] - p[1]) / la) * r] as const;
      const e = [p[0] + ((b[0] - p[0]) / lb) * r, p[1] + ((b[1] - p[1]) / lb) * r] as const;
      for (let k = 0; k <= 10; k++) {
        const t = k / 10;
        const u = 1 - t;
        this.push(
          u * u * s[0] + 2 * u * t * p[0] + t * t * e[0],
          u * u * s[1] + 2 * u * t * p[1] + t * t * e[1],
        );
      }
    });
  }

  private push(x: number, z: number): void {
    const n = this.xs.length;
    const d = n ? Math.hypot(x - this.xs[n - 1]!, z - this.zs[n - 1]!) : 0;
    if (n && d < 1e-6) return;
    this.at_.push(n ? this.at_[n - 1]! + d : 0);
    this.xs.push(x);
    this.zs.push(z);
  }

  get length(): number {
    return this.at_[this.at_.length - 1]!;
  }

  /** The point `d` metres along, straight on past either end. */
  point(d: number): [number, number] {
    let i = 1;
    while (i < this.xs.length - 1 && this.at_[i]! < d) i++;
    const a = this.at_[i - 1]!;
    const t = (d - a) / (this.at_[i]! - a || 1);
    return [
      this.xs[i - 1]! + (this.xs[i]! - this.xs[i - 1]!) * t,
      this.zs[i - 1]! + (this.zs[i]! - this.zs[i - 1]!) * t,
    ];
  }

  /** Put something `half` metres to each axle at `d` along it, facing the way it runs (or away from it). */
  place(d: number, half: number, out: Placed, backwards = false): void {
    const a = this.point(d + half);
    const b = this.point(d - half);
    out.x = (a[0] + b[0]) / 2;
    out.z = (a[1] + b[1]) / 2;
    const s = backwards ? -1 : 1;
    out.h = Math.atan2(-(a[1] - b[1]) * s, (a[0] - b[0]) * s);
  }
}

const clamp01 = (t: number) => Math.max(0, Math.min(1, t));

/** Starts and stops gently: 0 to 1, with a tenth of the way to get going and to stop. */
function gently(t: number): number {
  const u = clamp01(t);
  const r = 0.2;
  const v = 1 / (1 - r);
  if (u < r) return (v * u * u) / (2 * r);
  if (u > 1 - r) return 1 - (v * (1 - u) ** 2) / (2 * r);
  return v * (u - r / 2);
}

// Planes ------------------------------------------------------------------------------------------------

/** A plane's round, in ticks: planes set out a third of it apart, so never two are on the runway. */
export const PLANE_ROUND = 1200;
/** The runway's middle, back from the airport's own (m), and its ends. */
const RUNWAY_Z = 45;
const APPROACH = 1400;
const CLIMB = 1700;
const LAND_SPEED = 7;
const TAKE_OFF = 8;
const TOUCHDOWN = 135;
const LINE_UP = 100;
const LIFT_OFF = -90;
/** Metres it brakes over on the runway, the walk it goes on at (m a tick), and the ticks the braking takes. */
const BRAKES = 75;
const WALK = 1.3;
const BRAKING = (2 * BRAKES) / (LAND_SPEED + WALK);
/** Ticks into its round it is pushed back from its gate, and for how long; then how long it is on its way out. */
const PUSHED = 640;
const PUSHING = 90;
const OUT = 190;

/** Gates by jet bridges, each with the taxiway it uses, so no plane passes behind a parked one. */
const GATES = [
  { x: 23.5, via: 0 },
  { x: 63.5, via: 50 },
  { x: -16.5, via: -50 },
].map(({ x, via }) => {
  const inn = new Track(
    [
      [TOUCHDOWN, RUNWAY_Z],
      [via, RUNWAY_Z],
      [via, 6],
      [x, 6],
      [x, -12],
    ],
    12,
  );
  const push = new Track(
    [
      [x, -12],
      [x, 6],
      [x + 18, 6],
    ],
    12,
  );
  const out = new Track(
    [
      [x + 18, 6],
      [via, 6],
      [via, RUNWAY_Z + 11],
      [TOUCHDOWN, RUNWAY_Z + 11],
      [TOUCHDOWN, RUNWAY_Z],
      [LINE_UP, RUNWAY_Z],
    ],
    12,
  );
  return { inn, push, out };
});

/** How far (m) it flies above its usual way in and out, over hills in it (`planeLift`). */
export interface Lift {
  down: number;
  up: number;
}
const LEVEL: Lift = { down: 0, up: 0 };
/** The airport's edge, out from its middle; how far beyond it a plane is all of its lift higher; and the most (m). */
const EDGE = 150;
const LIFTED_BY = 220;
const MOST_LIFT = 110;
/** Metres it keeps above a hill, past the first of the ground beyond the edge. */
const OVER = 12;

/** Higher by `lift` at `d` metres out from the edge, all of it from `LIFTED_BY` on, and its nose with it. */
function raise(out: Placed, lift: number, d: number, nose: 1 | -1): void {
  if (!lift || d <= 0) return;
  out.y += lift * gently(d / LIFTED_BY);
  const steep = (lift * (gently((d + 1) / LIFTED_BY) - gently((d - 1) / LIFTED_BY))) / 2;
  out.pitch += nose * Math.atan(steep) * 0.7;
}

/** The lift an airport's planes need; `h` is the ground's height above the airport's, in its own frame. */
export function planeLift(h: (x: number, z: number) => number): Lift {
  const lift = { down: 0, up: 0 };
  const o: Placed = { x: 0, y: 0, z: 0, h: 0, pitch: 0, size: 1 };
  for (let t = 0; t < PLANE_ROUND; t += 2) {
    if (!planeAt(0, t, o)) continue;
    const d = Math.abs(o.x) - EDGE;
    const share = gently(d / LIFTED_BY);
    // (Right by the fence it has no height yet to speak of, whatever the way.)
    if (share < 0.05) continue;
    const way = o.x > 0 ? 'down' : 'up';
    lift[way] = Math.max(lift[way], Math.min(MOST_LIFT, (h(o.x, o.z) + OVER * share - o.y) / share));
  }
  return lift;
}

/**
 * Plane `k` of an airport, `t` ticks into its round, in the airport's own frame (x along the road, z back
 * from it, y above its ground). False while it is away.
 */
export function planeAt(k: number, t: number, out: Placed, lift = LEVEL): boolean {
  const g = GATES[k % GATES.length]!;
  out.y = 0.2;
  out.pitch = 0;
  out.size = 1;
  const flying = (x: number) => {
    out.x = x;
    out.z = RUNWAY_Z;
    out.h = Math.PI;
  };
  // Down the glide slope from far out, levelling off over the end of the runway.
  const down = APPROACH / LAND_SPEED;
  if (t < down) {
    const left = APPROACH - t * LAND_SPEED;
    flying(TOUCHDOWN + left);
    out.y = 0.2 + 150 * (left / APPROACH) ** 1.25;
    out.pitch = left < 120 ? 0.07 : -0.05 + 0.12 * clamp01((300 - left) / 180);
    out.size = clamp01((APPROACH - left) / 120);
    raise(out, lift.down, out.x - EDGE, -1);
    return true;
  }
  t -= down;
  // Brakes on the runway, then round to its gate at a walk.
  const fast = BRAKES;
  const slow = WALK;
  const brake = BRAKING;
  if (t < brake) {
    g.inn.place(LAND_SPEED * t - ((LAND_SPEED - slow) * t * t) / (2 * brake), 6, out);
    out.pitch = 0.07 * (1 - clamp01(t / 8));
    return true;
  }
  t -= brake;
  const rest = g.inn.length - fast;
  const walk = (rest + 8) / slow;
  if (t < walk) {
    // (Its last few metres it rolls to a stop.)
    const d = t * slow < rest - 8 ? t * slow : rest - ((walk - t) * slow) ** 2 / 32;
    g.inn.place(fast + d, 6, out);
    return true;
  }
  if (t < PUSHED - down - brake) {
    g.inn.place(g.inn.length, 6, out);
    return true;
  }
  t -= PUSHED - down - brake;
  // Pushed back, round to the runway's end, and off the way it landed.
  if (t < PUSHING) {
    g.push.place(g.push.length * gently(t / PUSHING), 6, out, true);
    return true;
  }
  t -= PUSHING;
  if (t < OUT) {
    g.out.place(g.out.length * gently(t / OUT), 6, out);
    return true;
  }
  t -= OUT;
  const run = LINE_UP - LIFT_OFF;
  const roll = (2 * run) / TAKE_OFF;
  if (t < roll) {
    flying(LINE_UP - (TAKE_OFF * t * t) / (2 * roll));
    out.pitch = 0.09 * clamp01((t / roll - 0.8) / 0.2);
    return true;
  }
  t -= roll;
  // Speeding up a little as it climbs.
  const gone = TAKE_OFF * t + 0.006 * t * t;
  if (gone > CLIMB) return false;
  flying(LIFT_OFF - gone);
  out.y = 0.2 + 270 * (gone / CLIMB) ** 1.15;
  out.pitch = 0.09 + 0.07 * clamp01(gone / 150);
  out.size = clamp01((CLIMB - gone) / 120);
  raise(out, lift.up, -out.x - EDGE, 1);
  return true;
}

/**
 * The lamps of plane `k`, `t` ticks into its round: red and green from its landing until it is at its gate, and again
 * as it is pushed back; it winks on the runway and in the air; and its landing lights are on full to land and to take
 * off by, less to find its way over the apron, and out once it is well up.
 */
export function planeLit(k: number, t: number, out: Lit): Lit {
  const landed = APPROACH / LAND_SPEED + BRAKING;
  const parked = landed + (GATES[k % GATES.length]!.inn.length - BRAKES + 8) / WALK;
  const rolls = PUSHED + PUSHING + OUT;
  const up = rolls + (2 * (LINE_UP - LIFT_OFF)) / TAKE_OFF;
  out.nav = t < parked || t > PUSHED ? 1 : 0;
  out.wink = t < landed || t >= rolls ? 1 : 0;
  if (t < landed) out.ahead = 1;
  else if (t < parked) out.ahead = 0.35;
  else if (t < PUSHED + PUSHING) out.ahead = 0;
  else if (t < rolls) out.ahead = 0.35;
  else out.ahead = 1 - clamp01((t - up - 60) / 25);
  return out;
}

/**
 * The lamps along a runway, in the airport's own frame: down both edges (just inside the lines on the hand-made one,
 * which is 40 m wide), green where one comes in, red at its end.
 */
export function runwayLamps(): { x: number; z: number; at: 'edge' | 'start' | 'end' }[] {
  const out: { x: number; z: number; at: 'edge' | 'start' | 'end' }[] = [];
  for (let k = 0; k <= 12; k++)
    for (const side of [-1, 1]) out.push({ x: -132 + k * 22, z: RUNWAY_Z + side * 18.2, at: 'edge' });
  for (let k = -2; k <= 2; k++) {
    out.push({ x: 149, z: RUNWAY_Z + k * 7.8, at: 'start' });
    out.push({ x: -149, z: RUNWAY_Z + k * 7.8, at: 'end' });
  }
  return out;
}

// Ships -------------------------------------------------------------------------------------------------

/** A ship's round, in ticks (a day): two ships are half of it apart. */
export const SHIP_ROUND = 1440;
export const SEA = 1300;
const BERTH_OFF = 12;
/** From a ship's middle to its bow, or its stern. */
const SHIP_HALF = 40;
const SHIP_IN = 460;
const SHIP_LIES = 460;
const SHIP_SLOWS = 420;

/** Does a ship lie at its berth, `t` ticks into its round? */
export const shipLies = (t: number): boolean => t >= SHIP_IN && t <= SHIP_IN + SHIP_LIES;

/**
 * A ship `t` ticks into its round. `x` is metres along the quay (its bow's way when it lies alongside)
 * and `z` metres out from the berth; `bend` is how wide it swings between the two. It comes in on one side
 * and goes out on the other, so two never meet, and turns a quarter turn each time. False while it is away:
 * further out than `reach`, which is short of the open sea where there is land in its way.
 */
export function shipAt(t: number, bend: number, out: Placed, reach = SEA): boolean {
  out.y = 0;
  out.pitch = 0;
  out.size = 1;
  const leaving = t > SHIP_IN + SHIP_LIES;
  if (leaving) t -= SHIP_IN + SHIP_LIES;
  else if (t > SHIP_IN) t = SHIP_IN;
  if (leaving && t > SHIP_IN) return false;
  // Metres of the way still to go to the berth (or come from it): steady, slowing over the last of it.
  const arc = (Math.PI / 2) * bend;
  const whole = SEA - bend - BERTH_OFF + arc;
  const slows = Math.min(SHIP_SLOWS, whole / 2);
  const v = (whole + slows) / SHIP_IN;
  const late = leaving ? t : SHIP_IN - t;
  const ramp = (2 * slows) / v;
  const far = late < ramp ? (v * late * late) / (2 * ramp) : slows + (late - ramp) * v;
  const side = leaving ? 1 : -1;
  if (far < arc) {
    const a = far / bend;
    out.x = side * bend * Math.sin(a);
    out.z = BERTH_OFF + bend * (1 - Math.cos(a));
    // Along the quay at the berth, bow in from the sea or out to it a quarter turn away.
    out.h = -side * a;
  } else {
    out.x = side * bend;
    out.z = BERTH_OFF + bend + (far - arc);
    out.h = -side * (Math.PI / 2);
  }
  if (out.z > reach + 5) return false;
  out.size = clamp01((reach + 5 - out.z) / Math.min(90, (reach + 5 - BERTH_OFF) * 0.6));
  return true;
}

/**
 * How a ship gets to a berth: how wide it swings (as wide as the water lets it) and how far out it can be seen, both
 * ways in water from bow to stern. `h` is the ground's height by metres along the quay and out from the berth, null
 * past the map's edge. Among islands, and on a pool in the desert, there is land in the way: the ship fades out short
 * of it, as it does out at sea, and where there is no room at all it comes and goes at the quay.
 * Of two swings as good as each other it takes the one clearer of what stands in the water (`taken`).
 */
export function shipCourse(
  h: (x: number, z: number) => number | null,
  taken: (x: number, z: number) => boolean = () => false,
): { bend: number; reach: number } {
  const o: Placed = { x: 0, y: 0, z: 0, h: 0, pitch: 0, size: 1 };
  const wet = (x: number, z: number, deep: number) => (h(x, z) ?? -99) <= deep;
  let best = { bend: 40, reach: 0, over: 0 };
  for (const bend of [130, 100, 70, 50, 40]) {
    let reach = SEA;
    let over = 0;
    for (let t = 0; t < SHIP_ROUND; t += 8) {
      if (!shipAt(t, bend, o, reach) || o.z <= BERTH_OFF + 0.5) continue;
      const [ax, az] = [Math.cos(o.h) * SHIP_HALF, -Math.sin(o.h) * SHIP_HALF];
      if (!wet(o.x, o.z, -3) || !wet(o.x + ax, o.z + az, -1) || !wet(o.x - ax, o.z - az, -1)) reach = o.z - 5;
      else for (const k of [-1, 0, 1]) if (taken(o.x + ax * k, o.z + az * k)) over++;
    }
    if (reach > best.reach * 1.1 || (reach > best.reach / 1.1 && over < best.over))
      best = { bend, reach, over };
  }
  return { bend: best.bend, reach: Math.max(best.reach, BERTH_OFF + 1) };
}
