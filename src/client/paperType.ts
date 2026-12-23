import { Later } from './later';

/** The town newspaper's words, and what writes with them (`src/late/words.ts`): a first issue is a month off. */
export const WORDS = new Later('words', () => import('../late/words'));
