import type { HomeWork } from './home';

/** What is said about the mayor's house (docs/plans/mayors-house.md). */

export const WORDS = {
  gift: 'The town has bought its mayor a house! It leans a bit.',
  // (The card comes once: whoever says "Later" has read here where the house will be.)
  giftText: 'It’s yours, and it’s free. Choose where now, or later: it waits in Build, among the parks.',
  choose: 'Choose where',
  later: 'Later',
  /** What each piece of work is called, and what it is. */
  work: {
    slide: { label: 'A slide', text: 'Out of the bedroom window, down into the garden.' },
    pond: { label: 'A duck pond', text: 'Three ducks come with it. The slide would end in it.' },
  } satisfies Record<HomeWork, { label: string; text: string }>,
  both: 'The slide ends in the pond. The ducks have complained.',
  straight: 'Have it put straight',
  /** By how often it has been. */
  straightText: [
    'A builder says it’s an hour’s work.',
    'He says it was straight on paper.',
    'He has brought a longer ruler.',
    'He says it’s the hill. There is no hill.',
    'He’d like you to stand further back.',
    'He has started to lean a bit himself.',
  ],
  ring: 'Ring the bell',
  down: 'Go to the door',
  noAnswer: 'Nobody is in. You’re out here.',
  rang: 'Ding-dong!',
  rung: 'Ding-dong! Everybody here has heard it.',
} as const;

/** It leans the other way now; said once it is done. */
export function done(info: Record<string, unknown>): string {
  if (info.work === 'slide') return 'The slide is up! It starts at the bedroom window';
  if (info.work === 'pond') return 'The pond is in, and three ducks have moved in with it';
  return Number(info.times) % 2
    ? 'The mayor’s house is straight! No, wait. Now it leans the other way'
    : 'The mayor’s house leans the way it used to again';
}

/** Somebody else is at the door. */
export const rings = (name: string | null, duck: boolean): string =>
  `Ding-dong! ${name ?? 'Somebody'} is at the mayor’s door${duck ? ', with a duck' : ''}.`;
