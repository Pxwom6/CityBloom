import type { FindWords } from './find';

/** The 8:14: a tram from 1911, with the driver's lunch in it. */
export const tram: FindWords = {
  states: [
    {
      title: 'The first hole',
      digging: 'Whatever it is, it is brass, and somebody has polished it.',
      done: 'Two lamps, back to back. One of them is on. It goes on further down.',
    },
    {
      title: 'A bigger hole',
      digging: 'There is glass all along it. Nobody has found the door.',
      done: 'A long roof with little windows in it, twice. One of them is open a crack.',
    },
    {
      title: 'A deep hole',
      digging: 'Under the roof there are more windows. One says “Wash me”, from the inside.',
      done: 'It has seats. And a bell, with a note on it: “Do not ring”.',
    },
    {
      title: 'All of it',
      digging: 'Wheels and steps. They are winding it up, one corner at a time.',
      done: 'The 8:14 to the harbour. The driver has left a note: “Back in five minutes”.',
    },
    {
      title: 'The hall',
      digging: 'It is getting a stop of its own, with a clock.',
      done: 'It has arrived.',
    },
  ],
  done: [
    'The first hole is dug. Two brass lamps stick out of it, and one of them is on.',
    'The dig has found a long roof with windows in it. It goes on further down.',
    'It has seats, all of them facing the same way. And a bell.',
    'It’s a tram, from 1911! The driver’s lunch is still in it.',
  ],
  open: 'The 8:14 has a stop of its own: the hall is open, and people are waiting for it to leave.',
  hall: 'Build it a stop',
  down: 'Go down and wind',
  doing: { label: 'Wind', note: 'The rope is on', how: 'Round and round' },
  pieces: [
    ['A lamp.', 'Another lamp. This one is on.'],
    ['A roof.', 'It has little windows.', 'More roof.', 'Somebody will have to clean these.'],
    [
      'Windows.',
      '“Wash me”, it says. From the inside.',
      'A bell! It says not to.',
      'Seats. All of them free.',
    ],
    ['Up she comes.', 'Now it leans the other way.', 'Mind the sandwich!', 'All aboard.'],
  ],
  paper: [
    [
      'Lamp post is taller than thought',
      'Two of them have come up near {street}, and they go on down. The old street must have been a good deal lower, says a man who has lived here since the spring.',
    ],
    [
      'Greenhouse found',
      'A long glass roof lies under the hill near {street}. The {paper} expects tomatoes. They would be very old tomatoes, and should not be eaten.',
    ],
    [
      'Greenhouse has a bell',
      'It also has forty seats, all of them facing the same way. So people used to sit and watch tomatoes. It was before television.',
    ],
    [
      '8:14 is running late',
      'What has been dug up near {street} is a tram from 1911, with the driver’s lunch still in it. One reader has been waiting for it. He has been told.',
    ],
    [
      'Tram arrives; nobody gets off',
      'The hall near {street} is open. The clock in it says 8:13, so there is no hurry. The sandwich is behind glass. The bell isn’t, and that was a mistake.',
    ],
  ],
};

/** What is said when somebody rings for it to stop, one after another. */
export const RING_WORDS = [
  'Ding ding. It has stopped.',
  'It has stopped already.',
  'It couldn’t be more stopped.',
  'It says “Do not ring”.',
] as const;
/** At its ends: pushing it alone, with somebody at the other end, and what falls out of the back. */
export const PUSH_WORDS = {
  alone: 'It rocks a bit. It wants somebody at the other end.',
  two: 'Again! Something is loose in there.',
  first: 'An umbrella!',
  more: 'And another.',
  last: 'That was all of them. No, wait.',
} as const;
/** On the platform, by the driver's things. */
export const LUNCH_WORDS = [
  'Cheese and pickle. One bite.',
  'It has kept very well.',
  'He did say five minutes.',
] as const;
