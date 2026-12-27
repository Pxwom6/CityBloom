import { Around, wrap } from './body';
import type { Place } from './place';

/** How the camera follows (metres, seconds, radians). */
export const FOLLOW = {
  /** On foot: how far behind, how high the point it looks past is, and how far to the side it stands. */
  foot: { back: 3.5, up: 1.5, side: 0.42, pitch: -0.13 },
  car: { back: 6.4, up: 1.75, side: 0, pitch: -0.17 },
  /**
   * On a phone held upright the picture is narrow and high: from further back, they nearer its middle, and looking a
   * little lower than it stands, for more street and less sky.
   */
  tall: { back: 1.22, up: 0.25, side: 0.4, tip: 0.1 },
  /** No nearer a wall than this, and no nearer the ground. */
  ball: 0.32,
  low: 0.42,
  /** And with this much between its line to them and a post; to a car, which is wider, and only while it goes slower than `slow` (m/s). */
  clear: 0.42,
  wide: { clear: 1.25, slow: 3 },
  /** Round them so far at most to see past one (radians). */
  swing: 0.75,
  /** Up and down as far as it looks. */
  down: -1.05,
  upTo: 0.95,
  /** Out again from a wall (m/s); in towards the player it goes at once. */
  out: 3.4,
  /**
   * With a wall at a car's back there is no room behind it but over it: so high it goes (m), this much clear of its
   * tail (m), and looks down at it.
   */
  above: { most: 4.6, clear: 1.3 },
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
  /** In a friend's car: once they look round themselves it stays where they put it, and only turns as the car does. */
  carried = false;
  /** How far behind what they drive, how high, and how far to its side: a bus wants more than a scooter. */
  car: { back: number; up: number; side?: number } = FOLLOW.car;
  /** Half the length of it (m). */
  half = 2.2;
  /** The picture is higher than it is wide. */
  tall = false;
  private at = 0;
  /** Swung so far round them, so that no lamp post stands before them (radians). */
  private dodge = 0;
  /** Lifted so far, to see over a car that stands between it and them (m). */
  private over = 0;
  /** Up over what they drive, for want of room behind it (m), and so much lower it looks for that (radians). */
  private high = 0;
  private down = 0;
  /** The height it looks from, following the feet a little behind (a kerb is no jolt). */
  private height = NaN;
  /** Seconds since the player turned it. */
  private rest = 10;
  /** Turning by itself to show them something (`face`). */
  private to: number | null = null;
  /** Somebody else drives (`carried`): since the player last looked round it turns as the car does, and no more. */
  private left = false;
  private went = NaN;
  private readonly around = new Around();

  /** Which way it looks in the end: `yaw` is what the player holds, and what "on" means to the stick. */
  get look(): number {
    return wrap(this.yaw + this.dodge);
  }

  /** How far up it looks in the end (radians). */
  get tip(): number {
    return this.pitch - (this.tall ? FOLLOW.tall.tip : 0) - this.down;
  }

  /** Behind somebody, at once. */
  set(who: Followed, driving: boolean): void {
    this.driving = driving;
    this.at = driving ? 1 : 0;
    this.yaw = who.heading;
    this.pitch = driving ? FOLLOW.car.pitch : FOLLOW.foot.pitch;
    this.height = who.y;
    this.share = 1;
    this.dodge = this.high = this.down = 0;
    this.rest = 10;
  }

  /** The player looks round (radians). */
  turn(dYaw: number, dPitch: number): void {
    this.yaw = wrap(this.yaw + dYaw);
    this.pitch = Math.max(FOLLOW.down, Math.min(FOLLOW.upTo, this.pitch + dPitch));
    if (dYaw || dPitch) {
      this.rest = 0;
      this.to = null;
      this.left = this.carried;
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
    const { tall } = this;
    if (!this.carried) this.left = false;
    if (!this.left) this.went = who.heading;
    if (this.driving && this.left) {
      const turned = wrap(who.heading - this.went) * (1 - Math.exp(-dt / 0.18));
      this.went = wrap(this.went + turned);
      this.yaw = wrap(this.yaw + turned);
    } else if (this.driving) {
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
      if (Math.abs(off) < 0.05 || (this.driving && !this.carried)) this.to = null;
    }

    if (Number.isNaN(this.height) || Math.abs(who.y - this.height) > 4) this.height = who.y;
    this.height += (who.y - this.height) * (1 - Math.exp(-dt / 0.09));

    const px = who.x;
    const py = this.height + mix('up') + (tall ? F.tall.up : 0);
    const pz = who.z;
    const cp = Math.cos(this.pitch);
    const back = mix('back') * (tall ? F.tall.back : 1);
    const aside = mix('side') * (tall ? F.tall.side : 1);
    // (On the move a post is gone before anybody has gone round it; waiting beside one, half the picture is post.)
    const looks = !this.driving || Math.abs(who.speed) < F.wide.slow;
    this.swing(place, px, py, pz, back * cp, aside, dt, looks);
    const look = this.look;
    const fx = Math.cos(look);
    const fz = Math.sin(look);
    const dx = -fx * cp * back - fz * aside;
    const dy = -Math.sin(this.pitch) * back;
    const dz = -fz * cp * back + fx * aside;
    const free = this.reach(place, px, py, pz, dx, dy, dz, who.y);
    this.share = free < this.share ? free : Math.min(free, this.share + (F.out * dt) / back);
    const s = this.share;
    this.x = px + dx * s;
    this.y = py + dy * s;
    this.z = pz + dz * s;
    let lift = 0;
    if (low && !this.driving)
      for (let t = 0.2; t < 1.05; t += 0.2) {
        const h = low(px + dx * s * t, pz + dz * s * t);
        if (h > -Infinity) lift = Math.max(lift, Math.min(2.4, (h + 0.3 - py) / t + py - this.y));
      }
    this.over += (lift - this.over) * (1 - Math.exp(-dt / 0.14));
    this.y += this.over;
    this.rise(place, who, back * s, dt);
    // Over the ground that rises behind them.
    const floor = place.floor(this.x, this.z, Math.max(this.y, who.y) + 0.9);
    if (floor !== null) this.y = Math.max(this.y, floor + F.low);
    this.distance = back * s;
  }

  /** Its back to a wall, a car would have the camera in its boot: up it goes, as far as nothing hangs over it there. */
  private rise(place: Place, who: Followed, behind: number, dt: number): void {
    const { most, clear } = FOLLOW.above;
    const room = this.half + clear;
    const want = this.driving ? most * Math.max(0, Math.min(1, (room - behind) / (room * 0.6))) : 0;
    let free = 0;
    if (want > 0) {
      const { x, y, z, around } = this;
      around.gather(place, x, z, FOLLOW.ball, y, y + most + FOLLOW.ball);
      around.posts.length = 0;
      const roof = place.floor(x, z, y + most + 0.5) ?? -Infinity;
      free = roof > y + 0.2 ? Math.max(0, roof - y - 0.5) : most;
      for (const w of around.walls)
        if (w.y0 > y + 0.3 && around.clearance(x, z) < FOLLOW.ball) free = Math.min(free, w.y0 - y - 0.3);
    }
    const up = Math.min(want, free);
    this.high += (up - this.high) * (1 - Math.exp(-dt / (up > this.high ? 0.16 : 0.35)));
    if (this.high < 1e-3) this.high = 0;
    this.y += this.high;
    // (They stay in the picture: it looks down to them by as much as it has risen.)
    const under = Math.atan2(this.y - who.y - 1, Math.max(1.2, behind));
    this.down = Math.max(0, under + this.pitch) * Math.min(1, this.high / 1.5);
  }

  /**
   * A lamp post or a trunk between the camera and them: round them it goes, to whichever side is nearer, and back
   * once they are past it. They stay where they are in the picture.
   */
  private swing(
    place: Place,
    px: number,
    py: number,
    pz: number,
    back: number,
    aside: number,
    dt: number,
    looks: boolean,
  ): void {
    let want = 0;
    if (looks) {
      // Where it would stand if it didn't swing, seen from them.
      const [c, s] = [Math.cos(this.yaw), Math.sin(this.yaw)];
      const [cx, cz] = [-c * back - s * aside, -s * back + c * aside];
      const long = Math.sqrt(cx * cx + cz * cz);
      const [ux, uz] = [cx / long, cz / long];
      place.posts(px, pz, long + 0.4, py - 1, py + 1, (p) => {
        const [dx, dz] = [p.x - px, p.z - pz];
        const far = Math.sqrt(dx * dx + dz * dz);
        if (far < 0.2 || far > long + 0.2) return;
        // (Leaning on it, they show beside it.)
        const clear = Math.min(p.r + (this.driving ? FOLLOW.wide : FOLLOW).clear, far * 0.66);
        const half = Math.asin(clear / far);
        const at = Math.atan2(dz * ux - dx * uz, dx * ux + dz * uz);
        if (Math.abs(at) >= half) return;
        // (The side it has chosen it keeps, unless the other is much nearer.)
        const way = this.dodge && Math.abs(at) < half * 0.6 ? Math.sign(this.dodge) : at > 0 ? -1 : 1;
        const turn = at + way * half;
        if (Math.abs(turn) > Math.abs(want)) want = turn;
      });
    }
    want = Math.max(-FOLLOW.swing, Math.min(FOLLOW.swing, want));
    this.dodge += (want - this.dodge) * (1 - Math.exp(-dt / (want ? 0.12 : 0.4)));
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
