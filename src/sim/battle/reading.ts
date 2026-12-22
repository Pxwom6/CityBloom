import type { BattleFrame, BattleResult, Outcome } from './types';

/**
 * How a battle's end is read by the cities that fought it (the score, the reports, the notices). The
 * battle itself calls it `raided` as soon as one thing it came for has fallen, even when nobody who
 * struck it is left; that stays as it is (replays and both friends' pages depend on it to the bit). A
 * raid whose whole force was knocked out before half of what it came for had fallen is read as beaten
 * off: `repelled`, with whatever it broke on the way still broken.
 */
export function readOutcome(
  outcome: Outcome,
  /** Attackers still in it at the end, or gone home (anyone not knocked out). */
  attackersLeft: number,
  aimed: number,
  down: number,
): Outcome {
  return outcome === 'raided' && attackersLeft === 0 && down * 2 < aimed ? 'repelled' : outcome;
}

/** The reading of a finished battle, every attacker counted (a helper's too). */
export function readResult(r: Pick<BattleResult, 'outcome' | 'units' | 'objectives'>): Outcome {
  const left = r.units.filter((u) => u.side === 0 && !u.out).length;
  return readOutcome(r.outcome, left, r.objectives.aimed, r.objectives.down);
}

/**
 * The attacker's page's account of the same battle, with whether its whole force was knocked out: its
 * own units, and how many of an ally's beside them came through.
 */
export function readAway(r: {
  outcome: Outcome;
  units: readonly { out: boolean }[];
  alliesLeft?: number;
  objectives: { aimed: number; down: number };
}): { outcome: Outcome; wiped: boolean } {
  // (An account that names no units says nothing of who was left.)
  const left = r.units.length ? r.units.filter((u) => !u.out).length + (r.alliesLeft ?? 0) : 1;
  return {
    outcome: readOutcome(r.outcome, left, r.objectives.aimed, r.objectives.down),
    wiped: r.outcome === 'raided' && left === 0,
  };
}

/** The same from a battle's last picture (the battle map): those that went home are no longer in it. */
export function readFrame(f: Pick<BattleFrame, 'outcome' | 'units' | 'sides' | 'targets'>): Outcome | null {
  if (!f.outcome) return null;
  const out = f.units.filter((u) => u.side === 0 && u.state === 2).length;
  const down = f.targets.filter((t) => t.hp <= 0).length;
  return readOutcome(f.outcome, (f.sides[0]?.total ?? 0) - out, f.targets.length, down);
}
