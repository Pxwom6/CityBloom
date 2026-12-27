import { Matrix4, Quaternion, Vector3 } from 'three';

/** How things on the dodgems sway and fly (`floor.ts`): for the eye alone. */

/** Something that is pushed aside and swings back. */
export class Springs {
  x = 0;
  z = 0;
  private vx = 0;
  private vz = 0;
  /** `stiff` (1/s²), and how soon it is still again (1/s). */
  constructor(
    private readonly stiff: number,
    private readonly dulls: number,
  ) {}
  push(x: number, z: number): void {
    this.vx += x;
    this.vz += z;
  }
  on(dt: number): void {
    for (let left = Math.min(0.1, dt); left > 1e-6; left -= 0.016) {
      const h = Math.min(0.016, left);
      this.vx += (-this.x * this.stiff - this.vx * this.dulls) * h;
      this.vz += (-this.z * this.stiff - this.vz * this.dulls) * h;
      this.x += this.vx * h;
      this.z += this.vz * h;
    }
  }
  still(): void {
    this.x = this.z = this.vx = this.vz = 0;
  }
}

/** Seconds a hat is in the air to another head, and how high it goes (m); the next of a pile follows so much later. */
const FLY = { long: 0.62, high: 1.25, after: 0.035 } as const;
/** Settling a place up or down on the same head. */
const DROP = 0.2;
/** It is flat for so long as it lands (s). */
const LANDS = 0.16;

interface Flying {
  /** On whose head, and at which place there. */
  key: number;
  at: Vector3;
  tilt: Quaternion;
  turn: number;
  from: Vector3 | null;
  t: number;
  long: number;
  high: number;
  spin: number;
  landed: number;
}

const M = new Matrix4();
const Q = new Quaternion();
const V = new Vector3();
const S = new Vector3();
const UP = new Vector3(0, 1, 0);
const ease = (u: number) => u * u * (3 - 2 * u);

/** Hats, each on its way to wherever it belongs now: whoever's it turns out to be, that is where it comes down. */
export class Flights {
  private readonly all: (Flying | null)[];
  constructor(
    count: number,
    /** Places on one head. */
    private readonly places: number,
  ) {
    this.all = Array.from({ length: count }, () => null);
  }

  again(): void {
    this.all.fill(null);
  }

  /** The hat `i` belongs at this place now, whose spot is `at`. */
  goes(i: number, key: number, at: Vector3, tilt: Quaternion, turn: number, dt: number): void {
    let f = this.all[i];
    if (!f) {
      f = this.all[i] = {
        ...{ key, at: at.clone(), tilt: tilt.clone(), turn, from: null },
        ...{ t: 0, long: 1, high: 0, spin: 0, landed: 9 },
      };
    }
    if (f.key !== key) {
      const other = Math.floor(f.key / this.places) !== Math.floor(key / this.places);
      // (In the air already: it only comes down somewhere else.)
      if (!f.from || other) {
        const air = f.from !== null && f.t < 0.7;
        if (!air) {
          f.from = f.at.clone();
          f.t = other ? -(key % this.places) * FLY.after : 0;
          f.long = other ? FLY.long : DROP;
          f.high = other ? FLY.high : 0;
          f.spin = other ? (i % 2 ? 1 : -1) * Math.PI * 2 : 0;
        }
      }
      f.key = key;
    }
    f.landed += dt;
    if (f.from) {
      f.t += dt / f.long;
      if (f.t >= 1) {
        f.from = null;
        f.landed = 0;
      }
    }
    if (f.from) {
      const u = Math.max(0, f.t);
      f.at.lerpVectors(f.from, at, ease(u));
      f.at.y += f.high * 4 * u * (1 - u);
      f.turn = turn + f.spin * (1 - u);
      f.tilt.identity().slerp(tilt, u);
    } else {
      f.at.copy(at);
      f.tilt.copy(tilt);
      f.turn = turn;
    }
  }

  each(put: (i: number, m: Matrix4) => void): void {
    this.all.forEach((f, i) => {
      if (!f) return;
      const flat = f.landed < LANDS ? Math.sin((f.landed / LANDS) * Math.PI) * 0.3 : 0;
      Q.setFromAxisAngle(UP, f.turn).premultiply(f.tilt);
      M.compose(V.copy(f.at), Q, S.set(1 + flat * 0.5, 1 - flat, 1 + flat * 0.5));
      put(i, M);
    });
  }
}
