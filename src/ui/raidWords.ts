/**
 * The words for how a raid ended (the war polish): the notice, the report's headline and the battle map's
 * last line all say the same thing. A raid wiped out used to "strike its target and leave", though nobody
 * left, and a perfect defence read as a defeat.
 */
import type { BattleTarget } from '../data/battle';
import { CIVIC } from '../data/civic';
import { readFrame } from '../sim/battle/reading';
import type { BattleFrame, Outcome } from '../sim/battle/types';
import type { BattleReport } from '../sim/systems/raids';
import { nameInSentence, unitsKnockedOut } from './warWords';

export const TARGETS: Record<string, string> = {
  military: 'military buildings',
  industry: 'industry',
  power: 'power plants',
  cityhall: 'the HQ, the seat of power',
} satisfies Record<BattleTarget, string>;

/** "a bunker", "an anti-air battery". */
function aBuilding(def: string): string {
  const name = nameInSentence(CIVIC.get(def)?.name ?? 'building');
  return `${/^[aeiou]/i.test(name) ? 'an' : 'a'} ${name}`;
}

type Info = Record<string, number | string>;
const num = (v: unknown) => Number(v) || 0;
const some = (n: number, one: string, many = `${one}s`) =>
  `${n.toLocaleString('en-US')} ${n === 1 ? one : many}`;

/** The notice when a battle in the city is over (the sim's `battleEnded`). */
export function raidOverNotice(i: Info): { text: string; tone: 'ok' | 'info' } {
  const from = String(i.from);
  const broke = typeof i.broke === 'string' && i.broke ? i.broke : null;
  const beaten = i.outcome === 'repelled';
  const head = beaten
    ? i.wiped
      ? `${from}'s raid was wiped out, but ${broke ? `it wrecked ${aBuilding(broke)}` : 'it did some damage first'}`
      : `${from}'s raid was beaten off`
    : i.outcome === 'withdrew'
      ? `${from}'s force pulled back`
      : i.wiped
        ? `${from}'s raiders struck their target, but none of them got home`
        : `${from}'s raiders struck their target and left`;
  const parts: string[] = [];
  if (num(i.collapsed)) parts.push(`${some(num(i.collapsed), 'building')} knocked down`);
  if (num(i.civics) && !(beaten && i.wiped && broke))
    parts.push(`${some(num(i.civics), 'city building')} to repair`);
  if (num(i.lost)) parts.push(`${num(i.lost).toLocaleString('en-US')} of our units knocked out`);
  parts.push(`${num(i.theirLost) ? num(i.theirLost).toLocaleString('en-US') : 'none'} of theirs knocked out`);
  const damage = num(i.collapsed) || num(i.civics);
  return {
    text: `${head}: ${parts.join(', ')}. ${damage ? 'Crews are repairing the damage; the' : 'The'} war room has the report.`,
    tone: beaten ? 'ok' : 'info',
  };
}

/** The notice when one of the city's forces has fought a neighbour (`expeditionReport`). */
export function forceReportNotice(i: Info): { text: string; tone: 'ok' | 'info' } {
  const to = String(i.to);
  const lost = num(i.lost);
  const hit = `${num(i.down).toLocaleString('en-US')} of their targets`;
  const units = lost ? `, and ${unitsKnockedOut(lost, 'our')}` : '';
  const head =
    i.outcome === 'raided'
      ? i.wiped
        ? `Our raid on ${to} struck home (${hit} knocked out), but none of our force got back`
        : `Our raid on ${to} struck home: ${hit} knocked out${units}`
      : i.outcome === 'repelled'
        ? i.wiped
          ? `Our raid on ${to} was wiped out, but it knocked out ${hit} first`
          : `Our raid on ${to} was beaten off${units}`
        : `Our force pulled back from ${to}${units}`;
  return { text: `${head}. The war room has the report.`, tone: i.outcome === 'raided' ? 'ok' : 'info' };
}

/** A battle report's headline. */
export function reportHead(
  r: Pick<BattleReport, 'help' | 'ours' | 'other' | 'outcome' | 'target' | 'wiped' | 'civics' | 'away'>,
): string {
  if (r.help)
    return `Our force helped ${r.other}: ${r.outcome === 'repelled' ? 'the defence held' : r.outcome === 'raided' ? 'the attack hit its targets' : 'the attackers pulled out'}`;
  const target = TARGETS[r.target] ?? r.target;
  if (r.ours) {
    if (r.outcome === 'raided')
      return `Our raid on ${r.other} hit ${target}${r.wiped ? ', but none of our force got back' : ''}`;
    if (r.outcome !== 'repelled') return `Our force pulled back from ${r.other}`;
    return r.wiped
      ? `Our raid on ${r.other} was wiped out${r.away ? `, but it knocked out ${r.away.objectives.down} of their ${r.away.objectives.aimed} targets` : ''}`
      : `Our raid on ${r.other} was beaten off`;
  }
  if (r.outcome === 'withdrew') return `${r.other}'s force pulled back`;
  if (r.outcome !== 'repelled')
    return `${r.other}'s raiders hit ${target}${r.wiped ? ', but none of them got home' : ''}`;
  if (!r.wiped) return `${r.other}'s raid was beaten off`;
  const only = r.civics.length === 1 && r.civics[0]!.wrecked ? r.civics[0]! : null;
  return `${r.other}'s raid was wiped out, but ${only ? `it wrecked ${aBuilding(only.def)}` : 'it did some damage first'}`;
}

/**
 * How a battle ended, on the battle map: from its last picture, or (the picture gone) as the city that
 * hosted it has it reported.
 */
export function battleOverLine(
  frame: Pick<BattleFrame, 'outcome' | 'units' | 'sides' | 'targets'> | null,
  reported: Outcome | null,
): string {
  const read = (frame && readFrame(frame)) ?? reported;
  if (read === 'raided') return 'the attackers hit their targets.';
  if (read === 'withdrew') return 'the attackers pulled out.';
  if (read !== 'repelled') return 'it ended.';
  if (frame?.outcome !== 'raided') return 'the defenders held.';
  const down = frame.targets.filter((t) => t.hp <= 0).length;
  return `the defenders held: every attacker was knocked out, for ${down} of the ${frame.targets.length} targets.`;
}
