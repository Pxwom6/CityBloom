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
  /** What the town has of it. */
  brings: (visitors: number, shops: string) =>
    `${visitors} people a day come only to look, and its shops have ${shops} more customers.`,
  /** It is paid for, but a road behind it has gone: cars are back until there is another. */
  open: 'The cars are back: they have no other way round. Build a road behind it, and they go.',
  none: 'No street here would do yet. It takes three shops, and another way round for the cars.',
  others: 'These would do:',
} as const;

/** The first anybody hears of it. */
export const nowhereToStroll = (people: string, street: string): string =>
  `${people} people live here now, and there is nowhere to stroll. ${street} could be your High Street.`;

/** Down in the street, on foot. */
export const DOWN_WORDS = {
  water: {
    jump: { label: 'Jump in', note: 'the fountain' },
    kick: { label: 'Splash' },
    in: [
      'It is exactly as cold as it looks.',
      'The fish pretends not to see you.',
      'Your socks will never forgive you.',
      'Somebody’s penny is stuck to you now.',
    ],
    got: (friend: string) => `${friend} got you!`,
    out: 'Everybody out! Here comes a siren.',
  },
  table: {
    sit: { label: 'Sit down', note: 'a free table' },
    eat: 'Eat',
    gone: ['All gone.', 'Not a crumb. The plate shines.', 'You could be rolled home now.'],
    race: (friend: string) => `Two spoons! You against ${friend}.`,
    raced: (mine: number, theirs: number, friend: string) =>
      mine > theirs
        ? `You ${mine}, ${friend} ${theirs}. You win. You also feel sick.`
        : mine < theirs
          ? `${friend} ${theirs}, you ${mine}. Eat faster next time.`
          : `${mine} each. Shake sticky hands.`,
  },
  bench: { label: 'Sit down', note: 'the bench' },
  band: {
    join: { label: 'Join in', note: 'with the band' },
    triangle: 'Ting',
    drum: 'Boom',
    how: 'Tap when the ring closes.',
    off: ['The dog looks at you.', 'That was somewhere else.', 'Interesting.'],
    good: [
      'The dog wags its tail.',
      'People stop to listen.',
      'Somebody throws a coin.',
      'They want it again!',
    ],
    both: (friend: string) => `You and ${friend}: that is a band now.`,
  },
} as const;

/** What comes to the table, and in how many bites it goes. */
export interface Meal {
  name: string;
  bites: number;
  /** Said as it is put down. */
  says: string;
}
export const MEALS: readonly Meal[] = [
  { name: 'pancakes', bites: 6, says: 'A tower of pancakes. You asked for a small one.' },
  { name: 'ice cream', bites: 4, says: 'Ice cream. It has started without you.' },
  { name: 'doughnuts', bites: 5, says: 'Five doughnuts. One for each finger.' },
  { name: 'cake', bites: 4, says: 'Somebody’s birthday cake. Eat quickly.' },
];
/** For two at one table. */
export const SUNDAE: Meal = { name: 'sundae', bites: 14, says: '' };

/** At noon: what comes out of the clock, in its own words or somebody else's. */
export const NOON_WORDS: Record<'goose' | 'cow' | 'bath' | 'washer' | 'snowman', readonly string[]> = {
  goose: ['Noon. The goose is on time, and tells everybody.', 'Noon. Nobody has dared to take its bow tie.'],
  cow: ['Noon. Nobody can say how the cow got up there.', 'Noon. She has a bell on. The clock hasn’t.'],
  bath: ['Noon. Somebody up there is having a bath.', 'Noon. It’s the second verse already.'],
  washer: ['Noon. The clock does the washing.', 'Noon. It is on its fastest programme.'],
  snowman: [
    'Noon. The snowman, all the year round. He isn’t doing well.',
    'Noon. He has brought his own fan.',
  ],
};
