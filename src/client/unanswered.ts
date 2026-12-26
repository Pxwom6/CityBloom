import { CIVIC, SERVICES_WANTED } from '../data/civic';
import type { ClientWorld } from './world';

/** What is said when nobody came, how loudly, and whether it is worth more than a line in the list. */
export interface Unanswered {
  text: string;
  tone: 'info' | 'bad';
  toast: boolean;
}

const WORDS = {
  crime: {
    category: 'police',
    thin: 'A crime went unanswered. Police coverage is thin.',
    none: 'A crime, and no police here yet to answer it. A police station would.',
  },
  death: {
    category: 'health',
    thin: 'An ambulance could not reach a patient in time.',
    none: 'A resident needed an ambulance, and there is no clinic here yet to send one.',
  },
} as const;

/**
 * A crime or a patient nobody came to. Where there is a station, that is a fault to mend, in red. A town without one
 * has done nothing wrong yet: it is told what is missing, and a village still too small to pay for one
 * (`SERVICES_WANTED`) finds it in the list of notices and hears no alarm.
 */
export function unanswered(
  kind: keyof typeof WORDS,
  world: Pick<ClientWorld, 'civics'> & { stats: { population: number } },
): Unanswered {
  const { category, thin, none } = WORDS[kind];
  for (const c of world.civics.values())
    if (CIVIC.get(c.def)?.category === category) return { text: thin, tone: 'bad', toast: true };
  return { text: none, tone: 'info', toast: world.stats.population >= SERVICES_WANTED };
}
