/**
 * Room between a battle's units on screen (the war polish). The battle keeps every land unit on the
 * road's centre line with nothing between them, so four tanks could stand on one spot and draw as one long
 * tank with three turrets. The battle is never touched (replays, both friends' pages): only where a unit is
 * drawn. Each takes a lane, right or left of the middle by its number, and units closer than their own
 * lengths are pushed apart, mostly along the road; the offset eases, so nothing jumps.
 */

export interface SpacedUnit {
  key: string;
  /** Where the battle has it, and its heading (0 faces −z). */
  x: number;
  z: number;
  yaw: number;
  /** Its hull: along its heading, and across (m). */
  length: number;
  width: number;
  /** Metres from the middle of the road here to a lane's middle. */
  lane: number;
  /** Which side of the road it keeps to: 0 or 1. */
  side: 0 | 1;
  /** It gives way to nobody: a wreck, or a superweapon. */
  fixed?: boolean;
}

/** Air between two units (m), and the furthest a unit is drawn from where the battle has it. */
const GAP = 0.8;
export const SPACING_REACH = 16;
/** Ticks for an offset to get about two thirds of the way to where it's heading. */
const EASE = 5;
/** Metres a tick an offset may change by (a toy tank's own speed, about), and how far off a wreck is seen. */
const SHIFT = 1.2;
const AHEAD = 8;

interface Offset {
  x: number;
  z: number;
}

export class BattleSpacing {
  private at = new Map<string, Offset>();
  private tick = -Infinity;

  clear(): void {
    this.at.clear();
    this.tick = -Infinity;
  }

  /** The offset a unit was last drawn at (none: where the battle has it). */
  offset(key: string): Offset {
    return this.at.get(key) ?? { x: 0, z: 0 };
  }

  /** Work out every unit's offset at display time `tick`; units not named are forgotten. */
  update(units: readonly SpacedUnit[], tick: number): void {
    // (Started, or the clock leapt: settled at once. The display clock steps back a little now and then,
    // as the sim's word comes in: nothing moves then.)
    const since = tick - this.tick;
    const fresh = !(since > -60 && since < 60);
    const gap = Math.max(0, since);
    this.tick = tick;
    const k = fresh ? 1 : 1 - Math.exp(-gap / EASE);
    const next = new Map<string, Offset>();
    const pos = units.map((u) => {
      const s = u.side ? 1 : -1;
      // Right of its heading is (cos yaw, −sin yaw).
      const wx = u.fixed ? 0 : Math.cos(u.yaw) * u.lane * s;
      const wz = u.fixed ? 0 : -Math.sin(u.yaw) * u.lane * s;
      const had = this.at.get(u.key);
      const o =
        had && !fresh ? { x: had.x + (wx - had.x) * k, z: had.z + (wz - had.z) * k } : { x: wx, z: wz };
      // (A wreck stays as it was drawn when it was knocked out.)
      if (u.fixed && had && !fresh) Object.assign(o, had);
      next.set(u.key, o);
      return o;
    });
    // A new unit, or a whole new picture, is settled with more passes than one already under way.
    const passes = fresh || units.some((u) => !this.at.has(u.key)) ? 24 : 4;
    for (let pass = 0; pass < passes; pass++) {
      let moved = false;
      for (let i = 0; i < units.length; i++)
        for (let j = i + 1; j < units.length; j++)
          if (this.part(units[i]!, pos[i]!, units[j]!, pos[j]!)) moved = true;
      if (!moved) break;
    }
    units.forEach((u, i) => {
      const o = pos[i]!;
      const had = this.at.get(u.key);
      if (had && !fresh) {
        const step = Math.hypot(o.x - had.x, o.z - had.z);
        const most = SHIFT * gap;
        if (step > most) {
          o.x = had.x + ((o.x - had.x) * most) / step;
          o.z = had.z + ((o.z - had.z) * most) / step;
        }
      }
      const d = Math.hypot(o.x, o.z);
      if (d > SPACING_REACH) {
        o.x *= SPACING_REACH / d;
        o.z *= SPACING_REACH / d;
      }
      next.set(u.key, o);
    });
    this.at = next;
  }

  /** Push two units apart if they stand in each other; false when they don't. */
  private part(a: SpacedUnit, oa: Offset, b: SpacedUnit, ob: Offset): boolean {
    if (a.fixed && b.fixed) return false;
    const dx = b.x + ob.x - (a.x + oa.x);
    const dz = b.z + ob.z - (a.z + oa.z);
    // Along and across the heading of the longer of the two.
    const lead = a.length >= b.length ? a : b;
    const fx = -Math.sin(lead.yaw);
    const fz = -Math.cos(lead.yaw);
    const along = dx * fx + dz * fz;
    const across = dx * -fz + dz * fx;
    const still = a.fixed ? a : b.fixed ? b : null;
    const needAlong = (a.length + b.length) / 2 + GAP + (still ? AHEAD : 0);
    const needAcross = (a.width + b.width) / 2 + GAP / 2;
    const overAlong = needAlong - Math.abs(along);
    const overAcross = needAcross - Math.abs(across);
    if (overAlong <= 0.01 || overAcross <= 0.01) return false;
    // Side by side with only a little to go: across; else one behind the other. A tie goes by the keys.
    // One that lies still is driven round, on the side of the middle of the road.
    const sideways = !!still || (overAcross < 1 && overAcross * 3 < overAlong);
    let c = sideways ? across : along;
    if (still && Math.abs(across) < needAcross / 2) {
      const mover = still === a ? b : a;
      // (Right of the mover's heading, in the frame `across` is measured in.)
      const right = Math.cos(mover.yaw) * -fz + -Math.sin(mover.yaw) * fx;
      c = (mover.side ? -1 : 1) * (right >= 0 ? 1 : -1) * (mover === b ? 1 : -1);
    }
    const over = sideways
      ? still
        ? needAcross - (Math.sign(c) === Math.sign(across) ? Math.abs(across) : -Math.abs(across))
        : overAcross
      : overAlong;
    const sign = Math.abs(c) > 0.05 ? Math.sign(c) : a.key < b.key ? 1 : -1;
    const ux = (sideways ? -fz : fx) * sign * over;
    const uz = (sideways ? fx : fz) * sign * over;
    const share = a.fixed ? 0 : b.fixed ? 1 : 0.5;
    oa.x -= ux * share;
    oa.z -= uz * share;
    ob.x += ux * (1 - share);
    ob.z += uz * (1 - share);
    return true;
  }
}
