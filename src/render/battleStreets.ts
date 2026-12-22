/**
 * What the town does while a battle goes on in it (the war polish): the sirens say residents head for the
 * shelters, yet the street under fire kept its rush hour, and cars drove through the tanks. Streets near a
 * unit still fighting are closed to cars and empty of walkers, and a car that is already there gives way
 * before it reaches one. Rules of the battle's units alone; the renderers for cars and walkers ask them.
 */

/** A battle's unit, or a wreck (`state` 2), where it is drawn. */
export interface Fighter {
  x: number;
  z: number;
  state: number;
}

/** Metres: streets this near a fighting unit are cleared, and this near a wreck. */
export const CLEAR = { fight: 150, wreck: 12 } as const;
const STEP = 30;
/** A car is whole this far from a unit (m), and gone this near it. */
export const GIVE_WAY = { from: 26, to: 9 } as const;

/** The streets a battle has cleared: `near` lists the streets within `r` metres of a point. */
export function streetsUnderFire(
  units: readonly Fighter[],
  near: (x: number, z: number, r: number) => Iterable<number>,
): Set<number> {
  const out = new Set<number>();
  // (A column is looked up once for every `STEP` metres of it, not once a tank.)
  const asked = new Set<string>();
  for (const u of units) {
    if (u.state === 2) {
      for (const id of near(u.x, u.z, CLEAR.wreck)) out.add(id);
      continue;
    }
    const x = Math.round(u.x / STEP) * STEP;
    const z = Math.round(u.z / STEP) * STEP;
    const key = `${x}:${z}`;
    if (asked.has(key)) continue;
    asked.add(key);
    for (const id of near(x, z, CLEAR.fight)) out.add(id);
  }
  return out;
}

/** How much of a car at (x, z) is still there: 1 clear of the battle, falling to 0 before it touches a unit. */
export function carShare(units: readonly Fighter[], x: number, z: number): number {
  let d = Infinity;
  for (const u of units) d = Math.min(d, Math.hypot(u.x - x, u.z - z));
  return Math.max(0, Math.min(1, (d - GIVE_WAY.to) / (GIVE_WAY.from - GIVE_WAY.to)));
}

const NONE: ReadonlySet<number> = new Set();

/** The rules kept up to date for the page: the streets worked out again about once a second. */
export class BattleStreets {
  /** Streets cleared now (segment ids); the same empty set while there is peace. */
  streets: ReadonlySet<number> = NONE;
  private units: readonly Fighter[] = [];
  private at = -Infinity;

  constructor(private near: (x: number, z: number, r: number) => Iterable<number>) {}

  /** The units on the field at display time `tick` (none: no battle). True when the streets changed. */
  update(units: readonly Fighter[], tick: number): boolean {
    this.units = units;
    if (!units.length) {
      this.at = -Infinity;
      if (this.streets === NONE) return false;
      this.streets = NONE;
      return true;
    }
    if (tick - this.at < 8 && tick >= this.at) return false;
    this.at = tick;
    const next = streetsUnderFire(units, this.near);
    const same = next.size === this.streets.size && [...next].every((id) => this.streets.has(id));
    if (!same) this.streets = next;
    return !same;
  }

  /** How much of a car at (x, z) to draw; at 0 it has gone. */
  readonly carShare = (x: number, z: number): number => (this.units.length ? carShare(this.units, x, z) : 1);
}
