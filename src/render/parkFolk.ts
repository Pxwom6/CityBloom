import { DMath } from '../sim/dmath';
import type { ClientWorld } from '../client/world';
import {
  FINE_M,
  FINE_SIZE,
  doors,
  fineAt,
  fineKey,
  infoOf,
  reachedPaths,
  toWorld,
  type ParkFrame,
  type ParkLayout,
  type ParkThing,
} from '../sim/park/plan';
import { Crowd, SHIRTS } from './crowd';
import { LIFT } from './parkGround';

/** The most guests drawn, by what the device is asked for (`ParkQuality`); one is drawn for this many a day. */
const SHARE = 0.3;
const FAR = 65535;
/** How big a grown-up is drawn: larger than life, to be seen from high up. */
const GROWN = 1.2;
/** A square of the way in, inside the gate: they come and go there. */
const DOORSTEP = [fineKey(-1, 1), fineKey(0, 1)];

/** Somewhere to go: how many squares of path it is away, from each of them. */
interface Goal {
  id: number;
  /** Which way they look once there, in the park's own metres. */
  u: number;
  v: number;
  steps: Uint16Array;
  /** On a ride they are out of sight for a while. */
  rides: boolean;
}

interface Guest {
  id: number;
  /** Where they stand, on the park's own metres, and which way they face there. */
  u: number;
  v: number;
  face: number;
  cell: number;
  goal: number;
  /** What they do besides walking: wait, or be on a ride, for so many seconds yet. */
  does: 'walk' | 'wait' | 'ride' | 'home';
  left: number;
  /** Where on a square they walk, how fast, how tall, and what they wear. */
  du: number;
  dv: number;
  pace: number;
  size: number;
  shirt: number;
  step: number;
}

/** The park's guests on its paths: from the gate to a ride, into the queue, on to it, and off to the next. */
export class ParkFolk {
  readonly crowd: Crowd;
  private list: Guest[] = [];
  private goals: Goal[] = [];
  private reached: Uint8Array = new Uint8Array(FINE_SIZE);
  private home: Uint16Array = new Uint16Array(FINE_SIZE);
  private seed = 7;
  private came = 0;

  constructor(
    private world: ClientWorld,
    readonly most: number,
  ) {
    this.crowd = new Crowd(most, 1);
  }

  private roll(): number {
    this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0;
    return this.seed / 4294967296;
  }

  /** The ways through the park have changed, or what stands along them. */
  lay(park: ParkLayout): void {
    this.reached = reachedPaths(park);
    const steps = (from: number[]): Uint16Array => {
      const out = new Uint16Array(FINE_SIZE).fill(FAR);
      const line = from.filter((k) => k >= 0 && this.reached[k]);
      for (const k of line) out[k] = 0;
      for (let n = 0; n < line.length; n++) {
        const [a, b] = fineAt(line[n]!);
        for (const [i, j] of SIDES) {
          const q = fineKey(a + i, b + j);
          if (q < 0 || !this.reached[q] || out[q] !== FAR) continue;
          out[q] = out[line[n]!]! + 1;
          line.push(q);
        }
      }
      return out;
    };
    this.home = steps(DOORSTEP);
    this.goals = [];
    for (const t of park.things.values()) {
      if (t.kind === 'gate') continue;
      const near = this.doorsteps(t);
      if (!near.length) continue;
      this.goals.push({
        id: t.id,
        u: t.u,
        v: t.v,
        steps: steps(near),
        rides: t.kind === 'coaster' || infoOf(t)?.what === 'ride',
      });
    }
    this.list = this.list.filter((g) => this.reached[g.cell]);
    for (const g of this.list) if (!this.goals[g.goal]) this.send(g);
  }

  /** The squares of path by a thing's door. */
  private doorsteps(t: ParkThing): number[] {
    const out: number[] = [];
    for (const k of doors(t).slice(0, 3)) {
      if (k < 0) continue;
      const [a, b] = fineAt(k);
      for (let j = -2; j <= 2; j++)
        for (let i = -2; i <= 2; i++) {
          const q = fineKey(a + i, b + j);
          if (q >= 0 && this.reached[q]) out.push(q);
        }
    }
    return out;
  }

  /** On to somewhere else, or home. */
  private send(g: Guest): void {
    const open = this.goals.filter((o) => o.steps[g.cell]! < FAR);
    if (!open.length || this.roll() < 0.12) {
      g.does = 'home';
      return;
    }
    g.goal = this.goals.indexOf(open[Math.floor(this.roll() * open.length)]!);
    g.does = 'walk';
  }

  private come(anywhere: boolean): Guest | null {
    let cell = DOORSTEP.find((k) => this.reached[k]) ?? -1;
    if (anywhere) {
      const all: number[] = [];
      for (let k = 0; k < FINE_SIZE; k++) if (this.reached[k]) all.push(k);
      cell = all[Math.floor(this.roll() * all.length)] ?? cell;
    }
    if (cell < 0) return null;
    const [a, b] = fineAt(cell);
    const child = this.roll() < 0.4;
    const g: Guest = {
      id: (this.came = (this.came + 1) % 9000),
      u: (a + 0.5) * FINE_M,
      v: (b + 0.5) * FINE_M,
      face: 0,
      cell,
      goal: 0,
      does: 'walk',
      left: 0,
      du: (this.roll() - 0.5) * 2.4,
      dv: (this.roll() - 0.5) * 2.4,
      pace: (child ? 1.7 : 1.25) * (0.85 + this.roll() * 0.3),
      size: child ? 0.85 : GROWN,
      shirt: Math.floor(this.roll() * SHIRTS.length),
      step: this.roll() * 6,
    };
    this.send(g);
    if (g.does === 'home') g.does = 'walk';
    return g;
  }

  /** How many are about: by the park's day, fewer late at night. */
  private wanted(guests: number, hour: number): number {
    const share = hour < 7 ? 0.08 : hour < 10 ? 0.5 : hour < 20 ? 1 : hour < 23 ? 0.65 : 0.25;
    return Math.min(this.most, Math.round(guests * SHARE * share));
  }

  update(f: ParkFrame, guests: number, hour: number, time: number, dt: number): void {
    const want = this.goals.length ? this.wanted(guests, hour) : 0;
    const fresh = !this.list.length;
    // (A park that comes into sight is full already; after that they come in at the gate, a few a second.)
    for (let n = fresh ? want : Math.min(2, want - this.list.length); n > 0; n--) {
      const g = this.come(fresh || this.roll() < 0.2);
      if (g) this.list.push(g);
    }
    if (this.list.length > want + 8) this.list[Math.floor(this.roll() * this.list.length)]!.does = 'home';
    const { crowd } = this;
    crowd.begin();
    const gone: Guest[] = [];
    for (const g of this.list) {
      const walks = this.move(g, dt);
      if (g.does === 'home' && this.home[g.cell] === 0) gone.push(g);
      if (g.does === 'ride') continue;
      const p = toWorld(f, g.u, g.v);
      const hop = walks ? Math.abs(Math.sin(g.step * 5)) * 0.1 : g.does === 'wait' ? Math.max(0, Math.sin(time * 5 + g.step * 9)) * 0.12 : 0; // prettier-ignore
      crowd.stroll(
        g.id,
        p.x,
        Math.max(0, this.world.ground.h(p.x, p.z)) + LIFT,
        p.z,
        -f.angle - g.face,
        SHIRTS[g.shirt]!,
        hop,
        g.size,
        g.size / GROWN,
      );
    }
    crowd.end(time);
    if (gone.length) this.list = this.list.filter((g) => !gone.includes(g));
  }

  /** One guest, `dt` seconds on. Is he walking? */
  private move(g: Guest, dt: number): boolean {
    if (g.does === 'wait' || g.does === 'ride') {
      g.left -= dt;
      if (g.left > 0) return false;
      const goal = this.goals[g.goal];
      if (g.does === 'wait' && goal?.rides) {
        g.does = 'ride';
        g.left = 9 + this.roll() * 12;
      } else this.send(g);
      return false;
    }
    const steps = g.does === 'home' ? this.home : this.goals[g.goal]?.steps;
    if (!steps) {
      this.send(g);
      return false;
    }
    const [a, b] = fineAt(g.cell);
    let next = g.cell;
    let best = steps[g.cell]!;
    for (const [i, j] of ROUND) {
      const k = fineKey(a + i, b + j);
      if (k < 0 || !this.reached[k]) continue;
      if (i && j && !(this.reached[fineKey(a + i, b)] && this.reached[fineKey(a, b + j)])) continue;
      if (steps[k]! < best) [best, next] = [steps[k]!, k];
    }
    const [na, nb] = fineAt(next);
    const [tu, tv] = [(na + 0.5) * FINE_M + g.du, (nb + 0.5) * FINE_M + g.dv];
    const [du, dv] = [tu - g.u, tv - g.v];
    const d = DMath.hypot(du, dv);
    const go = g.pace * dt;
    if (d <= Math.max(0.12, go)) {
      if (next === g.cell || best === FAR) {
        // There.
        const goal = this.goals[g.goal];
        if (g.does === 'home' || !goal) return false;
        g.does = 'wait';
        g.left = 4 + this.roll() * (goal.rides ? 14 : 6);
        g.face = Math.atan2(goal.v - g.v, goal.u - g.u);
        return false;
      }
      g.cell = next;
      return true;
    }
    g.u += (du / d) * go;
    g.v += (dv / d) * go;
    g.step += go;
    // (They turn as they walk, not on the spot.)
    const to = Math.atan2(dv, du);
    const off = Math.atan2(Math.sin(to - g.face), Math.cos(to - g.face));
    g.face += off * Math.min(1, dt * 8);
    return true;
  }

  /** How many there are, on the paths and on the rides (tests). */
  get count(): { out: number; riding: number } {
    const riding = this.list.filter((g) => g.does === 'ride').length;
    return { out: this.list.length - riding, riding };
  }
}

const SIDES = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0],
] as const;
const ROUND = [...SIDES, [1, -1], [1, 1], [-1, 1], [-1, -1]] as const;
