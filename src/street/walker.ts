import { Around, clearSpot, slide, TURNS, wrap, type Moved } from './body';
import type { Place } from './place';

/** How somebody on foot moves (metres, seconds): brisk, for a city of toys whose cars do 60. */
export const WALK = {
  /** Half how wide they are, and how tall. */
  r: 0.3,
  tall: 1.75,
  /** The highest step they take without a jump: kerbs, doorsteps, the back of a kerb on a slope. */
  step: 0.5,
  /** As fast as they run, at the stick's edge or with Shift; and at a walk. */
  run: 5.6,
  walk: 2.6,
  /** How soon they are at speed, and how soon they stand (s, most of the way). */
  start: 0.1,
  stop: 0.07,
  /** How fast they turn to face the way they go (radians a second). */
  turn: 13,
  jump: 4.6,
  gravity: 16,
  /** The longest step of the sums (s): a slow frame is made of several. */
  dt: 1 / 60,
};

/** How big somebody is, and the highest step they take: their own size in the street, a little less among furniture. */
export type Size = Pick<typeof WALK, 'r' | 'tall' | 'step'>;

/** What the player asks of them: a way to go in the world (its length up to 1: a run), and a jump. */
export interface Steps {
  x: number;
  z: number;
  jump: boolean;
}

/** Somebody on foot, anywhere there is a `Place`: a street, a pier, a room. */
export class Walker {
  x = 0;
  y = 0;
  z = 0;
  /** The way they face: (cos, sin) of it is (x, z), as the vehicles have it. */
  heading = 0;
  vx = 0;
  vz = 0;
  vy = 0;
  grounded = true;
  /** Metres walked, for their legs and the sound of their steps. */
  gone = 0;
  /** They ran into something in the last step. */
  touching = false;
  /** Set for a frame as they land from a jump or a fall: how fast (m/s). */
  landed = 0;
  private readonly around = new Around();
  private readonly to: Moved = { x: 0, z: 0, nx: 0, nz: 0, hit: false };

  constructor(private readonly size: Size = WALK) {}

  get speed(): number {
    return Math.sqrt(this.vx * this.vx + this.vz * this.vz);
  }

  /** Put them down somewhere: there, or at the nearest place there is room for them. False: there is none. */
  put(place: Place, x: number, z: number, up: number, heading = this.heading): boolean {
    const at = clearSpot(place, x, z, up, this.size.r + 0.02, 24);
    if (!at) return false;
    Object.assign(this, at);
    this.heading = heading;
    this.vx = this.vy = this.vz = 0;
    this.grounded = true;
    return true;
  }

  /** Taken to a spot, whatever is in the way (through a door): their legs go as fast as they do. */
  led(to: { x: number; y: number; z: number; heading: number }, speed: number, dt: number): void {
    const { x, y, z, heading } = to;
    Object.assign(this, { x, y, z, heading, vy: 0, grounded: true, landed: 0, touching: false });
    this.vx = Math.cos(heading) * speed;
    this.vz = Math.sin(heading) * speed;
    this.gone += speed * dt;
  }

  /** `dt` seconds of it. */
  step(place: Place, ask: Steps, dt: number): void {
    this.landed = 0;
    this.touching = false;
    const n = Math.max(1, Math.ceil(dt / WALK.dt - 1e-6));
    for (let k = 0; k < n; k++) this.tick(place, ask, dt / n, k === 0);
  }

  private tick(place: Place, ask: Steps, dt: number, first: boolean): void {
    const W = WALK;
    const want = Math.min(1, Math.sqrt(ask.x * ask.x + ask.z * ask.z));
    // In the air they go on as they were, with a little say in it.
    const ease = this.grounded ? (want > 0.01 ? W.start : W.stop) : 0.5;
    const a = 1 - Math.exp(-dt / ease);
    this.vx += (ask.x * W.run - this.vx) * a;
    this.vz += (ask.z * W.run - this.vz) * a;
    if (want < 0.01 && this.speed < 0.05) this.vx = this.vz = 0;
    if (want > 0.05) {
      const off = wrap(Math.atan2(ask.z, ask.x) - this.heading);
      this.heading = wrap(this.heading + Math.max(-W.turn * dt, Math.min(W.turn * dt, off)));
    }
    if (first && ask.jump && this.grounded) {
      this.vy = W.jump;
      this.grounded = false;
    }
    if (!this.grounded) {
      this.vy -= W.gravity * dt;
      this.y += this.vy * dt;
    }
    this.go(place, this.vx * dt, this.vz * dt);
    const { step } = this.size;
    const reach = this.grounded ? step : 0.12;
    const floor = place.floor(this.x, this.z, this.y + reach);
    if (floor === null) {
      // The floor went from under them (water rose, a road was cleared): to the nearest there is.
      if (!this.put(place, this.x, this.z, this.y + 40)) this.y = Math.max(this.y, 0);
      return;
    }
    if (this.grounded) {
      if (floor < this.y - step - 0.1) {
        this.grounded = false;
        this.vy = 0;
      } else this.y = floor;
    } else if (this.y <= floor && this.vy <= 0) {
      this.landed = -this.vy;
      this.y = floor;
      this.vy = 0;
      this.grounded = true;
    }
  }

  /** Move them that far, along walls and round the water's edge. */
  private go(place: Place, dx: number, dz: number): void {
    const far = Math.sqrt(dx * dx + dz * dz);
    if (far < 1e-5) return;
    const W = this.size;
    const { y } = this;
    this.around.gather(place, this.x, this.z, W.r * 2 + far + 0.1, y + 0.12, y + W.tall - 0.15);
    if (this.grounded) this.around.stepOver(this.x, this.z, y + W.step, W.r, !place.treads);
    const to = this.to;
    for (const turn of TURNS) {
      const c = Math.cos(turn);
      const s = Math.sin(turn);
      // (Turned aside they go as far as they get that way, not faster round a corner than straight on.)
      const ox = (dx * c - dz * s) * c;
      const oz = (dx * s + dz * c) * c;
      slide(this.around, this, ox, oz, W.r, to);
      if (place.floor(to.x, to.z, this.y + (this.grounded ? W.step : 0.12)) === null) continue;
      let gx = to.x - this.x;
      let gz = to.z - this.z;
      let gone = Math.sqrt(gx * gx + gz * gz);
      // Pushed out of something they were already in (a step up lets a rail count): gently, not in a leap.
      if (gone > far + 0.03) {
        const k = (far + 0.03) / gone;
        if (!this.around.between(this.x, this.z, this.x + gx * k, this.z + gz * k)) {
          gx *= k;
          gz *= k;
          gone *= k;
        }
      }
      this.x += gx;
      this.z += gz;
      if (this.grounded) this.gone += gone;
      if (to.hit) {
        this.touching = true;
        // They press on along the wall, not into it.
        const into = this.vx * to.nx + this.vz * to.nz;
        if (into < 0) {
          this.vx -= into * to.nx;
          this.vz -= into * to.nz;
        }
      }
      return;
    }
    this.touching = true;
    this.vx = this.vz = 0;
  }
}
