import type { FindWords } from './find';

/** The teapot: a giant's, and still warm. (Not drawn yet: these are the plan's words.) */
export const teapot: FindWords = {
  states: [
    { title: 'The first hole', digging: 'Whatever it is, it is warm.', done: 'It goes on further down.' },
    { title: 'A bigger hole', digging: 'It has a handle.', done: 'It goes on further down.' },
    { title: 'A deep hole', digging: 'It has a lid with a knob.', done: 'It goes on further down.' },
    { title: 'All of it', digging: 'Steam comes out.', done: 'A giant’s teapot, and it is still warm.' },
    { title: 'The hall', digging: 'It is getting a cosy.', done: 'It has a cosy.' },
  ],
  done: [
    'The first hole is dug. A spout sticks out of it.',
    'The dig has found a handle.',
    'It has a lid.',
    'It’s a teapot!',
  ],
  open: 'The teapot has a cosy: the hall is open, and there is a queue.',
  hall: 'Knit it a cosy',
  down: 'Go down and have a look',
  doing: { label: 'Hold', note: 'It’s under there', how: 'Hold, and let go' },
  pieces: [],
  paper: [
    ['Elephant’s trunk found', 'It has come up near {street}.'],
    ['Elephant has one large ear', 'It was found near {street}.'],
    ['Elephant is a flying saucer', 'It has a lid.'],
    ['Milk?', 'A teapot has been dug up near {street}.'],
    ['Teapot has a cosy', 'The hall near {street} is open.'],
  ],
};
