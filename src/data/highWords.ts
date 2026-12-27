import { HIGH_STEPS } from './highStreet';

/** What is said of the High Street (docs/plans/high-street.md), step by step: on its card, and once it is there. */
export interface StepWords {
  name: string;
  /** What it brings. */
  text: string;
  /** On the button that pays for it. */
  order: string;
  /** Once it is paid for. `street`: its name. */
  done: (street: string) => string;
}

export const STEP_WORDS: readonly StepWords[] = [
  {
    name: 'Lanterns and bunting',
    text: 'Flags across the street and a lantern on every pole.',
    order: 'Make it the High Street',
    done: (street) => `${street} is your High Street now. The flags are up!`,
  },
  {
    name: 'Tables and a fountain',
    text: 'Paving, and no more cars: they go round. Fire engines and ambulances still come through, and the tables hop out of their way.',
    order: 'Put the tables out',
    done: (street) => `No more cars on ${street}. Tables out, fountain on!`,
  },
  {
    name: 'The market',
    text: 'Striped roofs all the way along. In this town every day is Saturday.',
    order: 'Put the stalls up',
    done: (street) => `The market is open on ${street}. It smells of pancakes.`,
  },
  {
    name: 'The busker',
    text: 'Somebody small with something loud.',
    order: 'Let them play',
    done: (street) => `Somebody is playing on ${street}. Rather loud.`,
  },
  {
    name: 'The clock',
    text: 'It is big, and a bit crooked. What comes out of it at noon, nobody ordered.',
    order: 'Build the clock',
    done: (street) => `There is a clock over ${street} now. Watch it at noon.`,
  },
];
if (STEP_WORDS.length !== HIGH_STEPS) throw new Error('A step of the High Street without words');

export const HIGH_WORDS = {
  title: 'High Street',
  /** On the card of a street that would do. */
  pick: 'A street to stroll along, one step at a time. Flags first; from the second step on the cars go round.',
  all: 'That is all of it. The clock strikes at noon.',
  /** It is paid for, but a road behind it has gone: cars are back until there is another. */
  open: 'The cars are back: they have no other way round. Build a road behind it, and they go.',
  none: 'No street here would do yet. It takes three shops, and another way round for the cars.',
  others: 'These would do:',
} as const;

/** The first anybody hears of it. */
export const nowhereToStroll = (people: string, street: string): string =>
  `${people} people live here now, and there is nowhere to stroll. ${street} could be your High Street.`;
