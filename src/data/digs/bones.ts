import type { FindWords } from './find';

/** The digger: a very large dinosaur, who was at it already. */
export const bones: FindWords = {
  states: [
    {
      title: 'The first hole',
      digging: 'Whatever it is, it is white and smooth, and it rings when you knock.',
      done: 'It is as big as a bath, and somebody has sat in it. It goes on further down.',
    },
    {
      title: 'A bigger hole',
      digging: 'It has sides to it, one curved plank behind the other.',
      done: 'Eight planks a side, and none of them wood. Somebody has asked for a life jacket.',
    },
    {
      title: 'A deep hole',
      digging: 'Something long comes out at the back, and it gets thinner.',
      done: 'It is a tail. Nobody will say whose.',
    },
    {
      title: 'All of it',
      digging: 'A shoulder, an arm, and something yellow.',
      done: 'A very large dinosaur in a hard hat. It had found a smaller one, who had found one as well.',
    },
    {
      title: 'The hall',
      digging: 'They are getting a roof. It is a hard hat, to be on the safe side.',
      done: 'Everybody in there wears one now.',
    },
  ],
  done: [
    'The first hole is dug. Something white sticks out of it, and it rings when you knock.',
    'The dig has found a row of curved white planks. It goes on further down.',
    'It has a tail. It is a long one.',
    'It’s a dinosaur, and it was digging! It had found a smaller one.',
  ],
  open: 'The digger has a roof over its hard hat: the hall is open, and there is a queue.',
  hall: 'Build them a hall',
  down: 'Go down and knock',
  doing: { label: 'Knock', note: 'It’s under there', how: 'Knock the crust off' },
  pieces: [
    ['It rings!', 'So does this side.', 'You could sit in it.'],
    [
      'A curved one.',
      'And another.',
      'They go in pairs.',
      'A bit out of tune, this one.',
      'That is a very odd boat.',
    ],
    [
      'A knee?',
      'It wagged. No, that was you.',
      'And on it goes.',
      'It gets thinner.',
      'The end. There is a bow on it.',
    ],
    ['A hard hat. Safety first.', 'It has a brush. So that’s how.', 'A smaller one. It has a brush as well.', 'And that one has found one too.', 'A snail. It is still going.'], // prettier-ignore
  ],
  paper: [
    [
      'Bath found',
      'A very large one has come up near {street}, white, and in good condition. The diggers are looking for the taps.',
    ],
    [
      'Bath is a boat',
      'It has eight ribs a side, as a boat should. How it got up the hill near {street} is not known. The {paper} thinks: by rowing.',
    ],
    [
      'Boat had a tail',
      'It is long, and it is at the back, where a boat would have one. The man who knows boats says that you do see it sometimes.',
    ],
    [
      'Somebody was here first',
      'A very large dinosaur has been dug up near {street}, with a hard hat on and a brush in its hand. It was digging up a smaller one. The {paper} is sorry about the bath.',
    ],
    [
      'Dig opens, with a dig in it',
      'The hall near {street} is open, and hard hats must be worn. The snail is expected at the far wall in the spring.',
    ],
  ],
};

/** By its ribs, once they are out: what the button says, and what is said of who plays. */
export const RIB_WORDS = {
  label: 'Play',
  note: 'Eight ribs, nearly in tune',
  how: 'Tap the ribs',
  first: 'They work to music!',
  two: 'A duet!',
} as const;
