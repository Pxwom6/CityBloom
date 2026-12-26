import type { Advice, AdvisorId } from '../sim/systems/advisors';

/**
 * In what order the advisors stand: whoever has something that needs doing first, and those with nothing but good news
 * last. An open list keeps the order it opened in (`was`), so that no button moves from under a finger; an advisor who
 * had nothing to say then comes in below it.
 */
export function adviceOrder(
  was: readonly AdvisorId[],
  usual: readonly AdvisorId[],
  advice: readonly Pick<Advice, 'advisor' | 'severity'>[],
): AdvisorId[] {
  const worst = (id: AdvisorId) =>
    advice.reduce((m, a) => (a.advisor === id ? Math.max(m, a.severity) : m), -1);
  const fresh = usual.filter((id) => !was.includes(id) && worst(id) >= 0);
  return [...was, ...fresh.sort((a, b) => worst(b) - worst(a))];
}
