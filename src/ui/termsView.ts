/**
 * The treaty builder's list of terms (the war polish): only those that can stand with this neighbour now.
 * It listed all fourteen and opened on Peace whoever the neighbour was, so the first thing a new player
 * tried, at peace, was always refused; so were five others, and only once added and sent.
 */
import { TERM_KINDS, type Term, type TermKind } from '../data/diplomacy';
import type { DiplomacySummary } from '../sim/systems/diplomacy';

type Facts = Pick<DiplomacySummary, 'wars' | 'pacts' | 'vassal' | 'neighbours' | 'pariah'>;

/** Terms of which a treaty may hold more than one (each names its own district or town). */
const MANY: readonly TermKind[] = ['occupy', 'release', 'liberate'];
const FRIENDSHIP: readonly TermKind[] = ['nonAggression', 'alliance', 'defensivePact'];

/**
 * The terms that can be put to neighbour `to` now, beside those already in the treaty: the same facts the
 * sim refuses by (`termsRefusal`), which still has the last word on amounts and districts.
 */
export function openTerms(d: Facts, to: number, listed: readonly Term[]): TermKind[] {
  const war = d.wars.some((w) => w.with === to);
  const listedKinds = new Set(listed.map((t) => t.k));
  const peace = listedKinds.has('peace');
  const pacts = d.pacts.filter((p) => p.with === to && p.room === null);
  const inForce = (k: TermKind) => pacts.some((p) => p.term.k === k);
  return TERM_KINDS.filter((k) => {
    if (listedKinds.has(k) && !MANY.includes(k)) return false;
    if (FRIENDSHIP.includes(k)) return !d.pariah && !inForce(k) && (!war || peace);
    switch (k) {
      case 'peace':
        return war && !listedKinds.has('ceasefire');
      case 'ceasefire':
        return war && !peace;
      case 'dmz':
        // One each side's border, at most.
        return pacts.filter((p) => p.term.k === 'dmz').length < 2;
      case 'release':
        return inForce('occupy');
      case 'embargo':
        return !inForce('embargo');
      case 'trade':
        return inForce('embargo');
      case 'independence':
        return d.vassal?.overlord === to || !!d.neighbours.find((n) => n.id === to)?.vassal;
      case 'liberate':
        return war && d.neighbours.some((n) => n.subjectOf === to);
      default:
        return true;
    }
  });
}

/** The term the builder starts on: what a player most likely wants, among those open. */
export function firstTerm(open: readonly TermKind[]): TermKind {
  return (['peace', 'nonAggression'] as const).find((k) => open.includes(k)) ?? open[0] ?? 'reparations';
}

/** What a term does, in the line under the list. */
export const TERM_HINTS: Record<TermKind, string> = {
  ceasefire: 'The fighting stops for the hours you set; the war goes on after.',
  peace: 'The war is over.',
  reparations: 'One side pays the other a sum at once.',
  tribute: 'One side pays the other each month, for the months you set.',
  dmz: 'One side keeps no forces or military buildings near the border, for the months you set.',
  occupy: 'One side holds a district of the other’s and takes its taxes, until it is given or bought back.',
  release: 'An occupied district goes back to its own city.',
  nonAggression: 'Neither side raids or declares war on the other, for the months you set.',
  alliance: 'Each side comes to the other’s help, and neither raids the other.',
  defensivePact: 'Each side comes to the other’s help when it is attacked.',
  embargo: 'No trade between the two: its deals with the city end.',
  trade: 'The embargo is lifted, and the two may trade again.',
  independence: 'The vassal goes free, and pays its overlord no more.',
  liberate: 'It lets go of a town it holds.',
};
