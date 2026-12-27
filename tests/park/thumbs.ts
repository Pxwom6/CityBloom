import { Bump, CARS, DODGE, FLOOR, HATS, SEATS, type Seen } from '../../src/seat/rides/bump';
import { BEATS, HOLDS, OFF, OwnWheel, pushed } from '../../src/seat/rides/wheels';
import { DMath } from '../../src/sim/dmath';

/** Thumbs on the dodgems as there are, for the tests: they play to win, as well as one does on a phone. */

export const seen = (): Seen => ({
  ...{ x: 0, z: 0, nx: 1, nz: 0, vx: 0, vz: 0 },
  ...{ dazed: false, holds: false, tired: 0, spent: false, does: 0 },
});

/** Numbers from 0 to 1, the same ones for the same seed, in every browser. */
export function dice(seed: number): () => number {
  let n = Math.imul(seed + 1, 2654435761) >>> 0;
  return () => {
    n = (Math.imul(n ^ (n >>> 15), 2246822519) + 0x9e3779b9) >>> 0;
    return ((n ^ (n >>> 13)) >>> 0) / 2 ** 32;
  };
}

/** Somebody who goes after the nearest hat, thinks again every now and then, and holds on to theirs when one comes. */
export class Player {
  private next = 0;
  private does = OFF;
  private readonly roll: () => number;
  constructor(
    seed: number,
    /** How often they think again (s), and do they hold on to their hats? */
    private readonly every = 0.35,
    private readonly holds = true,
  ) {
    this.roll = dice(seed);
  }
  push(b: Bump, mine: number, t: number): number {
    if (t < this.next) return this.does;
    const { roll } = this;
    this.next = t + this.every * (0.5 + roll());
    const me = b.car(mine, seen());
    let best = Infinity;
    let to = seen();
    let near = Infinity;
    for (let i = 0; i < CARS; i++) {
      if (i === mine) continue;
      const o = b.car(i, seen());
      const far = Math.sqrt((o.x - me.x) * (o.x - me.x) + (o.z - me.z) * (o.z - me.z));
      near = Math.min(near, far);
      const likes = far - Math.min(3, b.count(i)) * 1.2 + roll() * 2;
      if (likes < best) [best, to] = [likes, o];
    }
    const late = 0.4;
    const way = DMath.atan2(to.z + to.vz * late - me.z, to.x + to.vx * late - me.x) + (roll() - 0.5) * 0.5;
    const hold = this.holds && near < 2.6 && b.count(mine) > 3 && roll() < 0.3;
    this.does = pushed(roll() < 0.06 ? null : way, hold);
    return this.does;
  }
}

/** A round with that many players, alone on one page. */
export function played(seed: number, players: number, till: number = DODGE.seconds): Bump {
  const b = new Bump();
  const all = Array.from({ length: players }, (_, i) => new Player(seed * 31 + i));
  const wheels = new Map(all.map((_, i) => [i, [new OwnWheel()]] as const));
  for (let k = 0; k <= till * 10; k++) {
    const t = k / 10;
    const beat = Math.floor((t - DODGE.go) * 10 + 1e-6);
    if (beat >= 0 && beat < BEATS)
      all.forEach((p, i) => (wheels.get(i)![0] as OwnWheel).push(beat, p.push(b, i, t)));
    b.to(t, wheels);
  }
  return b;
}

/** What a round came to in one line: every number of it, who has how many hats, and what happened how often. */
export function storyOf(b: Bump): string {
  const did = (what: string) => b.done.filter((o) => o.what === what).length;
  const hats = Array.from({ length: CARS }, (_, i) => b.count(i)).join(' ');
  return `${b.sum.toString(16)} | ${hats} | ${['hat', 'swap', 'held', 'bare', 'bonk'].map((w) => `${w} ${did(w)}`).join(', ')}`; // prettier-ignore
}

export { BEATS, CARS, DODGE, FLOOR, HATS, HOLDS, SEATS };
