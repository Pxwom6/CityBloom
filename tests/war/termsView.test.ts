import { describe, expect, it } from 'vitest';
import { TERM_KINDS, type Term, type TermKind } from '../../src/data/diplomacy';
import type { Sim } from '../../src/sim/sim';
import { diplomacySummary, termsRefusal } from '../../src/sim/systems/diplomacy';
import { TERM_HINTS, firstTerm, openTerms } from '../../src/ui/termsView';
import { dip, ok, rivals, treaty, warCity } from './economyHelpers';

/**
 * The treaty builder opened on Peace with a neighbour the city was at peace with, and listed five more
 * terms that were refused only once added and sent (the war polish).
 */

const FIRST: Record<TermKind, (sim: Sim, to: number) => Term> = {
  ceasefire: () => ({ k: 'ceasefire', hours: 72 }),
  peace: () => ({ k: 'peace' }),
  reparations: () => ({ k: 'reparations', payer: 'us', amount: 500 }),
  tribute: () => ({ k: 'tribute', payer: 'us', amount: 500, months: 12 }),
  dmz: () => ({ k: 'dmz', side: 'them', months: 12 }),
  occupy: () => ({ k: 'occupy', side: 'them', district: 2 }),
  release: () => ({ k: 'release', side: 'them', district: 1 }),
  nonAggression: () => ({ k: 'nonAggression', months: 24 }),
  alliance: () => ({ k: 'alliance' }),
  defensivePact: () => ({ k: 'defensivePact' }),
  embargo: () => ({ k: 'embargo' }),
  trade: () => ({ k: 'trade' }),
  independence: () => ({ k: 'independence' }),
  liberate: (sim, to) => ({
    k: 'liberate',
    town: rivals(sim).find((n) => n.rival!.subjectOf === to)?.id ?? 0,
  }),
};

/** Every kind the list offers is one the sim takes, and every kind it leaves out is one the sim refuses. */
function agrees(sim: Sim, to: number, listed: Term[] = []): TermKind[] {
  const open = openTerms(diplomacySummary(sim)!, to, listed);
  for (const k of TERM_KINDS) {
    const why = termsRefusal(sim, to, [...listed, FIRST[k](sim, to)]);
    if (open.includes(k)) expect(why, `${k} is offered`).toBeNull();
    else expect(why, `${k} is left out`).not.toBeNull();
  }
  return open;
}

describe('the treaty builder’s terms', () => {
  it('at peace start on a non-aggression pact, with no peace, ceasefire or freedom to offer', () => {
    const sim = warCity();
    const n = rivals(sim)[0]!;
    const open = agrees(sim, n.id);
    expect(firstTerm(open)).toBe('nonAggression');
    for (const k of ['peace', 'ceasefire', 'release', 'trade', 'independence', 'liberate'] as const)
      expect(open).not.toContain(k);
  });

  it('in a war start on peace, and offer friendship only beside it', () => {
    const sim = warCity();
    const n = rivals(sim)[0]!;
    ok(sim, { type: 'declareWar', neighbour: n.id, scale: 'war', reason: '' });
    const open = agrees(sim, n.id);
    expect(firstTerm(open)).toBe('peace');
    expect(open).toContain('ceasefire');
    expect(open).not.toContain('alliance');
    const after = agrees(sim, n.id, [{ k: 'peace' }]);
    expect(after).toContain('alliance');
    expect(after).not.toContain('peace');
    expect(after).not.toContain('ceasefire');
  });

  it('follow what is in force: an embargo to lift, a district to give back, a vassal to free, a town to liberate', () => {
    const sim = warCity();
    const [n, m] = rivals(sim);
    treaty(sim, n!.id, [{ k: 'embargo' }, { k: 'occupy', side: 'them', district: 1 }]);
    const open = agrees(sim, n!.id);
    expect(open).toContain('trade');
    expect(open).toContain('release');
    expect(open).not.toContain('embargo');
    expect(agrees(sim, m!.id)).not.toContain('trade');
    n!.rival!.vassal = { since: sim.state.tick };
    expect(agrees(sim, n!.id)).toContain('independence');
    delete n!.rival!.vassal;
    m!.rival!.subjectOf = n!.id;
    ok(sim, { type: 'declareWar', neighbour: n!.id, scale: 'war', reason: '' });
    expect(agrees(sim, n!.id)).toContain('liberate');
  });

  it('leave friendship out for a city that has fired the atom bomb, and say what each term does', () => {
    const sim = warCity();
    const n = rivals(sim)[0]!;
    treaty(sim, n.id, [{ k: 'embargo' }]);
    dip(sim).pariah = { tick: sim.state.tick };
    const open = agrees(sim, n.id);
    expect(open).not.toContain('nonAggression');
    expect(open).toContain(firstTerm(open));
    for (const k of TERM_KINDS) expect(TERM_HINTS[k], k).toMatch(/\.$/);
  });
});
