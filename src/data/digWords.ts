/**
 * What is said about something under the hill (docs/plans/the-dig.md) before anybody knows what it is; the rest is by
 * what it is (`digs/`). Comes late, with the panels and the street: the first download knows none of it.
 */
import { PIT_STATES, type FindId } from './dig';
import { FIND_WORDS } from './digs/all';
import type { StateWords } from './digs/find';

export const FLAG_WORDS = {
  title: 'Something is down there',
  text: 'Somebody’s spade went clonk. Nobody knows what it is. It isn’t a pipe.',
  /** Under a zoned lot nobody has built on, and in the fields behind the houses (`DigSpot.on`). */
  on: {
    lot: 'You zoned this lot, and it is empty. A hole here takes its place.',
    field: 'It lies behind the houses. They will tread a path to it from the road.',
  },
} as const;

export const pitWords = (find: FindId, state: number): StateWords =>
  FIND_WORDS[find].states[Math.min(Math.max(1, state), PIT_STATES + 1) - 1]!;
