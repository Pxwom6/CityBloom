import type { FindWords } from './find';

/** The ship: a long way from the sea. (Not drawn yet: these are the plan's words.) */
export const ship: FindWords = {
  states: [
    {
      title: 'The first hole',
      digging: 'Whatever it is, it is wood, and it goes up.',
      done: 'It goes on further down.',
    },
    { title: 'A bigger hole', digging: 'There is washing on it.', done: 'It goes on further down.' },
    { title: 'A deep hole', digging: 'It has a wheel.', done: 'It goes on further down.' },
    { title: 'All of it', digging: 'It has a parrot.', done: 'A pirate ship, a long way from the sea.' },
    { title: 'The hall', digging: 'It is getting a roof.', done: 'It has a roof.' },
  ],
  done: [
    'The first hole is dug. A pole sticks out of it.',
    'The dig has found a rope with washing on it.',
    'It has a wheel.',
    'It’s a pirate ship!',
  ],
  open: 'The ship has a roof: the hall is open, and there is a queue.',
  hall: 'Build it a hall',
  down: 'Go down and haul',
  doing: { label: 'Haul', note: 'It’s under there', how: 'Pull, hand over hand' },
  pieces: [],
  paper: [
    ['Very old tree found', 'It has come up near {street}.'],
    ['Tree has socks', 'They were on a line near {street}.'],
    ['Tree could be steered', 'There is a wheel on it.'],
    ['Ship turned left at the island', 'A pirate ship has been dug up near {street}.'],
    ['Ship has a roof', 'The hall near {street} is open.'],
  ],
};
