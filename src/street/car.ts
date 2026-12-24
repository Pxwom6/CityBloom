import { Around, slide, wrap, type Moved } from './body';
import type { Place } from './place';

/**
 * How a toy car drives (metres, seconds). The traffic round it does 50 to 100 km/h on the city's clock (18 m/s along
 * a street), so it keeps up with them at three quarters of its speed and takes a junction at half.
 */
export const DRIVE = {
  /** As fast as it goes: on a road, off it, and backwards. */
  top: 25,
  offRoad: 11,
  back: 7,
  /** How hard it pulls away, brakes, and slows by itself (m/s a second). */
  pull: 13,
  brake: 26,
  coast: 3.2,
  /** Its tightest turn (m, the middle of it), and how hard it may corner (m/s a second) before it runs wide. */
  tight: 4.6,
  grip: 15,
  /** How soon the wheels follow the thumb, going over and coming back (s for all the way). */
  over: 0.22,
  centre: 0.13,
  /** A thumb's wobble: nothing under `dead`, and gently at first (the power its push is raised to). */
  dead: 0.09,
  gentle: 1.7,
  /** What a hard turn at speed costs (m/s a second, wheel all the way over at the top): it slows into a corner. */
  scrub: 7,
  /**
   * The road's own help (`guide.ts`): with the wheel left alone the car turns towards where its lane goes, in about so
   * long (s). A thumb can't hold a line as a hand on a wheel does, and one on the pedal alone needn't.
   */
  follow: 0.32,
  /** How soon the car goes the way it points (s): its weight. */
  weight: 0.09,
  /**
   * Nose against a wall with the pedal down, it works its way round (radians a second) after so long (s): a thumb
   * that only ever pushes forward is never stuck.
   */
  shuffle: 1.7,
  patience: 0.12,
  /** Getting less far than this (m) is getting nowhere. */
  stir: 0.3,
  /** Turning on the spot hasn't done it (s): it rolls back a little by itself, so long and so fast, and tries again. */
  jammed: 1.3,
  roll: { for: 0.75, v: 3.2 },
  step: 0.42,
  dt: 1 / 60,
};
export type Drive = typeof DRIVE;

/** What the driver asks: pedals 0 to 1 (`brake` reverses once it stands), and the wheel -1 (left) to 1. */
export interface Pedals {
  go: number;
  brake: number;
  steer: number;
}

/** A thumb's push sideways as the wheel takes it. */
export function steerOf(push: number): number {
  const d = DRIVE.dead;
  const far = Math.min(1, Math.abs(push));
  if (far <= d) return 0;
  return Math.sign(push) * Math.pow((far - d) / (1 - d), DRIVE.gentle);
}

/** How long and wide it is, and how far its axles are from its middle (m). */
export interface CarSize {
  half: number;
  wide: number;
  axle: number;
}

export class ToyCar {
  x = 0;
  y = 0;
  z = 0;
  /** The way it points: (cos, sin) of it is (x, z), as the traffic has it. */
  heading = 0;
  /** Along the way it points (negative: backwards). */
  v = 0;
  /** Where the front wheels are, -1 to 1. */
  wheel = 0;
  /** How it lies on the ground, nose up and right side down (radians). */
  pitch = 0;
  roll = 0;
  /** How far each wheel hangs below that, or is pushed up over it (m): front right, front left, back right, back left. */
  readonly hang = [0, 0, 0, 0];
  /** How it leans on its springs, forward and to the side (radians): for show. */
  dip = 0;
  lean = 0;
  /** As fast as this road lets it go, if not `DRIVE.top`: a motorway is no lane. */
  top = DRIVE.top;
  /** Where the road goes on ahead, for when the wheel is left alone; null: straight on. */
  guide: { heading: number; top: number } | null = null;
  /** Is nobody steering, so that it follows that; and has it come off its road so? It looks for the way back then. */
  led = false;
  strayed = false;
  /** Off the road (slower, and it throws up grass and leaves). */
  rough = false;
  /** Goes where its wheels point: a tram keeps to its rails instead, and a boat to the water. */
  readonly steers: boolean = true;
  /** Set for a frame when it bumps into something: how hard (m/s). */
  bumped = 0;
  /** How long it has had a pedal down and got nowhere (s): wedged, if it goes on. */
  held = 0;
  private readonly spot = { x: 0, z: 0 };
  /** Which way it goes, a moment behind the way it points. */
  protected way = 0;
  private wasBack = false;
  /**
   * How long it has been pushing at something without getting anywhere (s), where that was and when it last touched it;
   * which way it works round it (0: not chosen), and for how long that way has been shut too.
   */
  private pinned = 0;
  private readonly from = { x: 0, z: 0 };
  private touched = 1;
  private side = 0;
  private swung = 0;
  /** Rolling back out of a corner by itself, for so much longer (s). */
  private rolling = 0;
  protected readonly wall = { x: 0, z: 0 };
  protected readonly around = new Around();
  protected readonly to: Moved = { x: 0, z: 0, nx: 0, nz: 0, hit: false };

  /** `feel`: how this one drives (`garage.ts`), if not as `DRIVE` has it. */
  constructor(
    readonly size: CarSize,
    readonly feel: Drive = DRIVE,
  ) {}

  put(place: Place, x: number, z: number, up: number, heading: number, v = 0): void {
    this.x = x;
    this.z = z;
    this.heading = this.way = heading;
    this.v = v;
    this.wheel = this.dip = this.lean = 0;
    this.pinned = this.side = this.swung = this.rolling = 0;
    this.strayed = false;
    this.guide = null;
    this.from.x = this.spot.x = x;
    this.from.z = this.spot.z = z;
    this.held = 0;
    this.y = place.floor(x, z, up) ?? 0;
    this.settle(place, 1);
  }

  /** What of it stands on the ground: itself, or each of a tram's cars. */
  get stands(): readonly { x: number; y: number; z: number; heading: number; pitch: number }[] {
    return [this];
  }

  /** How sharply it turns now (radians a second) with the wheel all the way over. */
  turnRate(v = Math.abs(this.v)): number {
    return v < 0.01 ? 0 : Math.min(v / this.feel.tight, this.feel.grip / v);
  }

  /** How far to the side of its nose its middle goes in a turn (radians): a long one's tail follows round. */
  protected slip(rate: number): number {
    void rate;
    return 0;
  }

  /** `dt` seconds of it; `onRoad` says whether a place is road. */
  step(place: Place, ask: Pedals, dt: number, onRoad: (x: number, z: number) => boolean): void {
    this.bumped = 0;
    this.rough = !onRoad(this.x, this.z);
    const n = Math.max(1, Math.ceil(dt / DRIVE.dt - 1e-6));
    for (let k = 0; k < n; k++) this.tick(place, ask, dt / n);
  }

  private tick(place: Place, ask: Pedals, dt: number): void {
    const D = this.feel;
    const was = this.v;
    const guide = ask.steer || this.v < 0 || this.wasBack ? null : this.guide;
    const top = Math.min(this.rough ? D.offRoad : (this.top * D.top) / DRIVE.top, guide?.top ?? Infinity);
    if (this.rolling > 0) {
      this.rolling = ask.go > 0.05 ? this.rolling - dt : 0;
      this.v = this.rolling > 0 ? Math.max(-D.roll.v, this.v - D.pull * dt) : 0;
      const turn = -this.side * Math.min(1, dt / D.over);
      this.wheel = Math.max(-1, Math.min(1, this.wheel + turn));
    }
    // Brake first, then back: a new press of the brake from a standstill reverses.
    else if (ask.brake > 0.05 && ask.go <= 0.05) {
      if (this.v > 0.3 && !this.wasBack) this.v = Math.max(0, this.v - D.brake * ask.brake * dt);
      else {
        this.wasBack = true;
        this.v = Math.max(-D.back, this.v - D.pull * 0.7 * ask.brake * dt);
      }
    } else {
      this.wasBack = false;
      if (ask.go > 0.05) {
        if (this.v < 0) this.v = Math.min(0, this.v + D.brake * dt);
        else {
          // Strong from rest, and dying away towards its top.
          const share = this.v / top;
          if (share < ask.go) this.v = Math.min(top * ask.go, this.v + D.pull * (1.12 - share) * dt);
        }
      } else this.v -= Math.sign(this.v) * Math.min(Math.abs(this.v), D.coast * dt);
    }
    // On to the grass at speed: it slows, not stops.
    if (this.v > top) this.v = Math.max(top, this.v - (this.rough ? 14 : D.brake * 0.8) * dt);

    const hand = Math.max(-1, Math.min(1, ask.steer));
    this.led = !hand;
    if (hand) this.strayed = false;
    let aim = hand;
    if (guide && this.v > 0.5) {
      const want = wrap(guide.heading - this.heading) / D.follow / this.turnRate();
      aim = Math.max(-0.9, Math.min(0.9, want));
    }
    if (this.rolling <= 0) {
      const back = Math.abs(aim) < Math.abs(this.wheel) || aim * this.wheel < 0;
      const turn = dt / (back ? D.centre : D.over);
      this.wheel += Math.max(-turn, Math.min(turn, aim - this.wheel));
    }
    const rate = this.turnRate() * this.wheel * Math.sign(this.v);
    this.heading = wrap(this.heading + rate * dt);
    if (this.v > 0) this.v = Math.max(0, this.v - D.scrub * Math.abs(this.wheel) * (this.v / D.top) * dt);
    this.way = wrap(
      this.way + wrap(this.heading + this.slip(rate) - this.way) * (1 - Math.exp(-dt / D.weight)),
    );

    const gone = this.v * dt;
    this.touched += dt;
    if (gone && this.go(place, Math.cos(this.way) * gone, Math.sin(this.way) * gone)) this.touched = 0;
    if ((this.x - this.from.x) ** 2 + (this.z - this.from.z) ** 2 > D.stir ** 2 || !(ask.go || ask.brake)) {
      this.pinned = 0;
      this.from.x = this.x;
      this.from.z = this.z;
    } else if (this.touched < 0.1) this.pinned += dt;
    if (this.rolling > 0) this.pinned = 0;
    else if (this.pinned > D.jammed && !this.wasBack) {
      this.rolling = D.roll.for;
      this.pinned = 0;
      this.side ||= 1;
    } else if (this.pinned > D.patience) this.shuffle(place, hand, dt);
    else if (!this.pinned && this.v > 2) this.side = this.swung = 0;
    this.settle(place, 1 - Math.exp(-dt / 0.06));

    if ((this.x - this.spot.x) ** 2 + (this.z - this.spot.z) ** 2 > 4) {
      this.held = 0;
      this.spot.x = this.x;
      this.spot.z = this.z;
    } else if (ask.go > 0.05 || ask.brake > 0.05) this.held += dt;

    const ease = 1 - Math.exp(-dt / 0.12);
    this.dip += (Math.max(-1, Math.min(1, (was - this.v) / dt / 26)) * 0.05 - this.dip) * ease;
    this.lean += ((rate * this.v) / D.grip) * 0.07 * ease - this.lean * ease;
  }

  /** Turn it where it stands, towards the way the thumb asks or the way that is more nearly along the wall. */
  protected shuffle(place: Place, aim: number, dt: number): void {
    const back = this.wasBack ? -1 : 1;
    if (Math.abs(aim) > 0.15) this.side = Math.sign(aim) * back;
    else if (!this.side) {
      // The way its lane lies, or whichever of the wall's two ways is nearer to where it was going.
      const across = Math.cos(this.way) * this.wall.z - Math.sin(this.way) * this.wall.x;
      const home = this.guide ? wrap(this.guide.heading - this.heading) : 0;
      this.side = Math.abs(home) > 0.12 ? Math.sign(home) : across * back < -0.05 ? -1 : 1;
      this.strayed = true;
    }
    const { half, wide } = this.size;
    const reach = Math.max(0.1, half - wide);
    const was = this.heading;
    const next = was + this.side * DRIVE.shuffle * dt;
    const ends: number[] = [];
    this.around.gather(place, this.x, this.z, half + 0.4, this.y + DRIVE.step, this.y + 1.4);
    for (const end of [reach, -reach]) {
      const [c, s] = [Math.cos(was) * end, Math.sin(was) * end];
      const at = { x: this.x + c, z: this.z + s };
      slide(this.around, at, Math.cos(next) * end - c, Math.sin(next) * end - s, wide, this.to);
      ends.push(this.to.x, this.to.z);
    }
    const [ax, az, bx, bz] = ends as [number, number, number, number];
    const heading = Math.atan2(az - bz, ax - bx);
    const turned = Math.abs(wrap(heading - was));
    this.x = (ax + bx) / 2;
    this.z = (az + bz) / 2;
    this.way = wrap(this.way + wrap(heading - was));
    this.heading = heading;
    this.wheel += (this.side * back - this.wheel) * Math.min(1, dt / 0.1);
    // Jammed this way too (between a wall and a tree): the other way, then.
    this.swung = turned < DRIVE.shuffle * dt * 0.25 ? this.swung + dt : 0;
    if (this.swung > 0.35 && Math.abs(aim) <= 0.15) {
      this.side = -this.side;
      this.swung = 0;
    }
  }

  /** Move it, its two ends each kept out of the walls, so that it swings round what it catches on. */
  protected go(place: Place, dx: number, dz: number): boolean {
    const { half, wide } = this.size;
    const reach = Math.max(0.1, half - wide);
    const far = Math.sqrt(dx * dx + dz * dz);
    this.around.gather(place, this.x, this.z, half + far + 0.2, this.y + DRIVE.step, this.y + 1.4);
    const c = Math.cos(this.heading) * reach;
    const s = Math.sin(this.heading) * reach;
    const to = this.to;
    slide(this.around, { x: this.x + c, z: this.z + s }, dx, dz, wide, to);
    const [ax, az, hitA, nax, naz] = [to.x, to.z, to.hit, to.nx, to.nz];
    slide(this.around, { x: this.x - c, z: this.z - s }, dx, dz, wide, to);
    const hit = hitA || to.hit;
    let x = (ax + to.x) / 2;
    let z = (az + to.z) / 2;
    let heading = this.heading;
    let met = hit;
    if (hit) {
      heading = Math.atan2(az - to.z, ax - to.x);
      const nx = nax + to.nx;
      const nz = naz + to.nz;
      const n = Math.sqrt(nx * nx + nz * nz) || 1;
      this.wall.x = nx / n;
      this.wall.z = nz / n;
      // What was going into the wall is lost, and a little of it comes back: a toy's bump.
      const into = -(Math.cos(this.way) * nx + Math.sin(this.way) * nz) / n;
      const v = Math.abs(this.v) * Math.max(0, into * Math.sign(this.v));
      if (v > 1.2) this.bumped = Math.max(this.bumped, v);
      this.v *= 1 - Math.min(1, Math.max(0, into * Math.sign(this.v))) * 1.18;
    }
    if (place.floor(x, z, this.y + DRIVE.step) === null || this.wet(place, x, z, heading)) {
      // The water's edge: it stops there, and backs away from it.
      if (Math.abs(this.v) > 1.2) this.bumped = Math.max(this.bumped, Math.abs(this.v) * 0.6);
      this.v *= -0.15;
      met = true;
      this.wall.x = -Math.cos(this.way);
      this.wall.z = -Math.sin(this.way);
      ({ x, z } = this);
      heading = this.heading;
    }
    this.x = x;
    this.z = z;
    this.way = wrap(this.way + wrap(heading - this.heading));
    this.heading = heading;
    return met;
  }

  /** Would a wheel stand in the water, where none does now? */
  protected wet(place: Place, x: number, z: number, heading: number): boolean {
    const c = Math.cos(heading) * this.size.axle;
    const s = Math.sin(heading) * this.size.axle;
    const up = this.y + DRIVE.step + 0.4;
    const nose = Math.sign(this.v) || 1;
    return place.floor(x + c * nose, z + s * nose, up) === null;
  }

  /** Down on to its wheels: the height under its four corners, and how that tips it. */
  protected settle(place: Place, ease: number): void {
    const c = Math.cos(this.heading);
    const s = Math.sin(this.heading);
    const { axle, wide } = this.size;
    const under = (u: number, v: number) =>
      place.floor(this.x + c * u - s * v, this.z + s * u + c * v, this.y + DRIVE.step + 0.2) ?? this.y;
    const w = wide * 0.8;
    const [fl, fr, bl, br] = [under(axle, -w), under(axle, w), under(-axle, -w), under(-axle, w)];
    const y = (fl + fr + bl + br) / 4;
    // Down hill it follows the ground; off a kerb or an edge it drops, no faster than it would fall.
    this.y = y < this.y - 0.6 ? this.y - 0.22 : this.y + (y - this.y) * Math.max(ease, 0.35);
    this.pitch += (Math.atan2((fl + fr - bl - br) / 2, 2 * axle) - this.pitch) * ease;
    this.roll += (Math.atan2((fl + bl - fr - br) / 2, 2 * w) - this.roll) * ease;
    const [nose, side] = [Math.tan(this.pitch) * axle, Math.tan(this.roll) * w];
    [fr - nose + side, fl - nose - side, br + nose + side, bl + nose - side].forEach((h, k) => {
      const want = Math.max(-0.16, Math.min(0.16, h - this.y));
      this.hang[k]! += (want - this.hang[k]!) * Math.max(ease, 0.3);
    });
  }
}
