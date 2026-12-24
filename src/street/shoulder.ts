import { Around, wrap } from './body';
import type { Place } from './place';

/** How the camera follows (metres, seconds, radians). */
export const FOLLOW = {
  /** On foot: how far behind, how high the point it looks past is, and how far to the side it stands. */
  foot: { back: 3.5, up: 1.5, side: 0.42, pitch: -0.13 },
  car: { back: 6.4, up: 1.75, side: 0, pitch: -0.17 },
  /** No nearer a wall than this, and no nearer the ground. */
  ball: 0.32,
  low: 0.42,
  /** And with this much between its line to them and a post. */
  clear: 0.42,
  /** Up and down as far as it looks. */
  down: -1.05,
  upTo: 0.95,
  /** Out again from a wall (m/s); in towards the player it goes at once. */
  out: 3.4,
  /** A thumb or a hand's rest, after which it comes round behind by itself (s). */
  rest: 1.1,
};

/** What it follows: the feet, which way they face, and how fast they go. */
export interface Followed {
  x: number;
  y: number;
  z: number;
  heading: number;
  speed: number;
}

/** The camera behind somebody's shoulder, or behind their car: anywhere there is a `Place`. */
export class Shoulder {
  /** Which way it looks (a heading, as everything on the roads has it), and up or down. */
  yaw = 0;
  pitch = FOLLOW.foot.pitch;
  /** Where it stands. */
  x = 0;
  y = 0;
  z = 0;
  /** How far of the way back it is now (0 to 1): a wall behind the player brings it in. */
  share = 1;
  /** Metres from the point it looks past. */
  distance = 3.5;
  /** On foot or at the wheel: `at` goes from one to the other. */
  driving = false;
  /** How far behind what they drive, and how high: a bus wants more than a scooter. */
  car: { back: number; up: number } = FOLLOW.car;
  private at = 0;
  /** Stepped so far to the side, so that no lamp post stands before them (m). */
  private dodge = 0;
  /** Lifted so far, to see over a car that stands between it and them (m). */
  private over = 0;
  /** The height it looks from, following the feet a little behind (a kerb is no jolt). */
  private height = NaN;
  /** Seconds since the player turned it. */
  private rest = 10;
  /** Turning by itself to show them something (`face`). */
  private to: number | null = null;
  private readonly around = new Around();

  /** Behind somebody, at once. */
  set(who: Followed, driving: boolean): void {
    this.driving = driving;
    this.at = driving ? 1 : 0;
    this.yaw = who.heading;
    this.pitch = driving ? FOLLOW.car.pitch : FOLLOW.foot.pitch;
    this.height = who.y;
    this.share = 1;
    this.rest = 10;
  }

  /** The player looks round (radians). */
  turn(dYaw: number, dPitch: number): void {
    this.yaw = wrap(this.yaw + dYaw);
    this.pitch = Math.max(FOLLOW.down, Math.min(FOLLOW.upTo, this.pitch + dPitch));
    if (dYaw || dPitch) {
      this.rest = 0;
      this.to = null;
    }
  }

  /** Something happened over there: it turns that way by itself, unless the player takes over. */
  face(yaw: number): void {
    this.to = yaw;
  }

  /**
   * A frame of it. `side` is how far the stick is pushed to the side on foot: the view comes round with it, so that
   * one thumb is enough to go round a corner. `low` is the top of whatever stands about that can be seen over.
   */
  follow(place: Place, who: Followed, dt: number, side = 0, low?: (x: number, z: number) => number): void {
    const F = FOLLOW;
    this.rest += dt;
    this.at += ((this.driving ? 1 : 0) - this.at) * (1 - Math.exp(-dt / 0.25));
    const wheel = { ...F.car, ...this.car };
    const mix = (k: 'back' | 'up' | 'side') => F.foot[k] + (wheel[k] - F.foot[k]) * this.at;
    if (this.driving) {
      if (this.rest > F.rest) {
        // Behind the car, backwards as well as forwards: it swings round less the slower it goes.
        const ease = 1 - Math.exp((-dt / 0.28) * Math.min(1, Math.abs(who.speed) / 5 + 0.05));
        this.yaw = wrap(this.yaw + wrap(who.heading - this.yaw) * ease);
        this.pitch += (F.car.pitch - this.pitch) * (1 - Math.exp(-dt / 0.6));
      }
    } else if (side && this.rest > 0.15) this.yaw = wrap(this.yaw + side * 1.45 * dt);

    if (this.to !== null) {
      const off = wrap(this.to - this.yaw);
      this.yaw = wrap(this.yaw + off * (1 - Math.exp(-dt / 0.2)));
      if (Math.abs(off) < 0.05 || this.driving) this.to = null;
    }

    if (Number.isNaN(this.height) || Math.abs(who.y - this.height) > 4) this.height = who.y;
    this.height += (who.y - this.height) * (1 - Math.exp(-dt / 0.09));

    const px = who.x;
    const py = this.height + mix('up');
    const pz = who.z;
    const cp = Math.cos(this.pitch);
    const fx = Math.cos(this.yaw);
    const fz = Math.sin(this.yaw);
    const back = mix('back');
    const aside = mix('side') + this.dodge;
    const dx = -fx * cp * back - fz * aside;
    const dy = -Math.sin(this.pitch) * back;
    const dz = -fz * cp * back + fx * aside;
    const free = this.reach(place, px, py, pz, dx, dy, dz, who.y);
    this.share = free < this.share ? free : Math.min(free, this.share + (F.out * dt) / back);
    const s = this.share;
    this.x = px + dx * s;
    this.y = py + dy * s;
    this.z = pz + dz * s;
    this.stepAside(place, px, py, pz, dt);
    let lift = 0;
    if (low && !this.driving)
      for (let t = 0.2; t < 1.05; t += 0.2) {
        const h = low(px + dx * s * t, pz + dz * s * t);
        if (h > -Infinity) lift = Math.max(lift, Math.min(1.3, (h + 0.3 - py) / t + py - this.y));
      }
    this.over += (lift - this.over) * (1 - Math.exp(-dt / 0.14));
    this.y += this.over;
    // Over the ground that rises behind them.
    const floor = place.floor(this.x, this.z, Math.max(this.y, who.y) + 0.9);
    if (floor !== null) this.y = Math.max(this.y, floor + F.low);
    this.distance = back * s;
  }

  /** A lamp post or a trunk between the camera and them: a step to whichever side is nearer, and back behind it. */
  private stepAside(place: Place, px: number, py: number, pz: number, dt: number): void {
    const [dx, dz] = [px - this.x, pz - this.z];
    const long = Math.sqrt(dx * dx + dz * dz);
    let want = 0;
    if (!this.driving && long > 1.2) {
      const [ux, uz] = [dx / long, dz / long];
      place.posts(this.x + dx / 2, this.z + dz / 2, long / 2 + 0.6, py - 1, py + 1, (p) => {
        const along = (p.x - this.x) * ux + (p.z - this.z) * uz;
        if (along < 0.15 || along > long - 0.35) return;
        // How far right of the line from the camera to them it would stand if the camera hadn't stepped aside.
        const share = 1 - along / long;
        const right = (p.z - this.z) * ux - (p.x - this.x) * uz + this.dodge * share;
        const clear = p.r + FOLLOW.clear;
        if (Math.abs(right) >= clear) return;
        const way = this.dodge && Math.abs(right) < clear * 0.6 ? Math.sign(this.dodge) : right > 0 ? -1 : 1;
        const step = (way * clear + right) / share;
        if (Math.abs(step) > Math.abs(want)) want = step;
      });
    }
    want = Math.max(-1.3, Math.min(1.3, want));
    this.dodge += (want - this.dodge) * (1 - Math.exp(-dt / (want ? 0.1 : 0.35)));
    if (Math.abs(this.dodge) < 1e-3) this.dodge = 0;
  }

  /** How far back along its way the camera can stand (0 to 1): as a ball, clear of walls and of what is overhead. */
  private reach(
    place: Place,
    px: number,
    py: number,
    pz: number,
    dx: number,
    dy: number,
    dz: number,
    feet: number,
  ): number {
    const F = FOLLOW;
    const long = Math.sqrt(dx * dx + dy * dy + dz * dz);
    const flat = Math.sqrt(dx * dx + dz * dz);
    const a = this.around;
    const lo = Math.min(py, py + dy) - F.ball * 0.6;
    const hi = Math.max(py, py + dy) + F.ball * 0.6;
    a.gather(place, px + dx / 2, pz + dz / 2, flat / 2 + F.ball, lo, hi);
    a.posts.length = 0;
    const start = Math.min(F.ball, a.clearance(px, pz, F.ball));
    const n = Math.ceil(long / 0.18);
    let [x, z] = [px, pz];
    for (let k = 1; k <= n; k++) {
      const t = k / n;
      const [qx, qz] = [px + dx * t, pz + dz * t];
      const y = py + dy * t;
      if (a.walls.length && (a.between(x, z, qx, qz) || a.clearance(qx, qz, F.ball) < start - 1e-3))
        return (k - 1) / n;
      // A deck, a roof or an awning between it and them.
      const over = place.floor(qx, qz, y + F.ball * 0.6);
      if (over !== null && over > y - F.ball * 0.6 && over > feet + 1) return (k - 1) / n;
      x = qx;
      z = qz;
    }
    return 1;
  }
}
