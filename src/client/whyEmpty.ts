import { GROWTH } from '../data/balance';
import type { BuildingDetails } from '../sim/protocol';
import { calendarSpan } from '../sim/time';
import type { UtilityStats } from '../sim/systems/utilities';

type Factor = BuildingDetails['factors'][number];

/** What the inspector says of an abandoned building: why nobody lives there, and what comes of it. */
export interface WhyEmpty {
  /** What keeps people away, worst first. */
  why: Factor[];
  /** The ones a player can still do something about (for "Would help"). */
  open: Factor[];
  /** Things are good enough again: people are on their way back. */
  returning: boolean;
  /** What happens if nobody comes. */
  ruin: string;
}

const UTILITY: [RegExp, keyof UtilityStats][] = [
  [/^(no power|power shortage)/i, 'power'],
  [/^(no water|water shortage)/i, 'water'],
  [/^sewage/i, 'sewage'],
];

/**
 * An empty building asks for no power, water or drains, so its own figures stay as they were the day its
 * people left: where the town has plenty again, the reason is told as past, and isn't asked for twice.
 */
export function whyEmpty(d: BuildingDetails, town: UtilityStats): WhyEmpty {
  const bad = d.factors.filter((f) => f.value < -0.004).sort((a, b) => a.value - b.value);
  const past = (f: Factor) => {
    const u = UTILITY.find(([re]) => re.test(f.label))?.[1];
    return !!u && town[u].unserved === 0 && town[u].supply > town[u].demand;
  };
  return {
    why: bad.map((f) => (past(f) ? { ...f, label: `${f.label} when they left` } : f)),
    open: bad.filter((f) => !past(f)),
    returning: d.connected && d.happiness >= GROWTH.reoccupyHappiness,
    ruin: `Left empty it falls into ruin in about ${calendarSpan(
      GROWTH.abandonAt + GROWTH.abandonedDecayHours - d.distress,
    )}, and something new can grow here.`,
  };
}
