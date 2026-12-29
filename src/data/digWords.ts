/**
 * What is said about something under the hill (docs/plans/the-dig.md) before anybody knows what it is; the rest is by
 * what it is (`digs/`). Comes late, with the panels and the street: the first download knows none of it.
 */
import { PIT_STATES, type FindId } from './dig';
import { FIND_WORDS } from './digs/all';
import type { StateWords } from './digs/find';

export const FLAG_WORDS = {
  title: 'Something is down there',
  // (That a spade went clonk, and that it isn't a pipe, they have just been told: `clonk` in src/late/dig.ts.)
  text: 'It is big, it is hard, and nobody knows what it is. There is one way to find out.',
  /** Under a zoned lot nobody has built on, and in the fields behind the houses (`DigSpot.on`). */
  on: {
    lot: 'You zoned this lot, and it is empty. A hole here takes its place.',
    field: 'It lies behind the houses. They will tread a path to it from the road.',
  },
} as const;

export const pitWords = (find: FindId, state: number): StateWords =>
  FIND_WORDS[find].states[Math.min(Math.max(1, state), PIT_STATES + 1) - 1]!;
