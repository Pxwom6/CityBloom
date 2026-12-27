import type { FindWords } from './find';

export const gnomes: FindWords = {
  states: [
    {
      title: 'The first hole',
      digging: 'Whatever it is, it is red, and it has a point.',
      done: 'It goes on further down. The diggers are having their sandwiches.',
    },
    {
      title: 'A bigger hole',
      digging: 'There are more points. Somebody has started counting.',
      done: 'Thirteen points, twelve of them in rows. Nobody has said “carrots” for an hour.',
    },
    {
      title: 'A deep hole',
      digging: 'Under each point there is a nose.',
      done: 'They have beards, all of them. The digger with the beard feels watched.',
    },
    {
      title: 'All of it',
      digging: 'Coats, boots, and whatever it is they are holding.',
      done: 'Forty garden gnomes and their general. One was told the wrong way.',
    },
    {
      title: 'The hall',
      digging: 'They are getting a roof. It is a hat.',
      done: 'They have a roof over their hats.',
    },
  ],
  done: [
    'The first hole is dug. Something red sticks out of it, and it has a point.',
    'The dig has found twelve more points, all in rows. It goes on further down.',
    'They have noses. And beards. Thirty-three of them so far.',
    'It’s an army of garden gnomes! Forty of them, and a general.',
  ],
  open: 'The gnomes have a roof over their hats: the hall is open, and there is a queue.',
  hall: 'Build them a hall',
  down: 'Go down and brush',
  doing: { label: 'Brush', note: 'It’s under there', how: 'Rub the earth off' },
  // Before there is anything of them to see but this. (Later it goes by what he holds: `GNOME_WORDS`.)
  pieces: [
    ['Red.', 'Still red.', 'It has a point.'],
    ['Another one.', 'And another.', 'They’re in a row.', 'This one is a bit bent.', 'It isn’t a carrot.', 'It is definitely not a carrot.'], // prettier-ignore
    ['A nose!', 'He has a beard.', 'So does he.', 'That one winked. No, it didn’t.', 'Good morning.', 'Somebody has polished his nose.', 'He looks surprised.', 'What a moustache.'], // prettier-ignore
  ],
  paper: [
    [
      'Giant carrot found under the hill',
      'It has come up near {street}, bright red and very pointed. It is upside down, says a man who knows carrots. The diggers go on.',
    ],
    [
      'It is a whole field of carrots',
      'Twelve more have been dug up near {street}, in rows, all of them upside down. Somebody has some questions to answer, probably a rabbit.',
    ],
    [
      'The carrots have beards',
      'And noses. The man who knows carrots has gone home. The {paper} is keeping its head, and so, it seems, are the carrots.',
    ],
    [
      'It was never carrots',
      'Forty garden gnomes and their general have been dug up near {street}, in very good order. The {paper} would like to say that it never said carrots.',
    ],
    [
      'Forty gnomes under one hat',
      'The hall near {street} is open. Visitors swear that the gnomes don’t move. The attendant swears that they do, and has asked for a chair with its back to the wall.',
    ],
  ],
};

/** Down there: a few words about whoever has just come out, by what he holds. */
export const GNOME_WORDS: Record<string, string> = {
  umbrella: 'He was told it would rain.',
  fishing: 'He has caught a boot. He is very proud of it.',
  lantern: 'He has left the light on all this time.',
  watering: 'The flowers will be all right.',
  tea: 'His tea is stone cold.',
  book: 'He is at the best bit. Don’t tell him.',
  spade: 'He has a spade. He could have helped.',
  snail: 'He walks his snail. They are nearly home.',
  telescope: 'He saw you coming.',
  trumpet: 'He knows one tune.',
  lollipop: 'He isn’t sharing.',
  duck: 'It squeaks. He would rather you didn’t know.',
  flower: 'It’s for his mum.',
  ladle: 'The general. That is a ladle.',
};
/** They only move when nobody looks. */
export const WATCHED_WORDS = {
  turned: 'Were they looking at you before?',
  behind: 'Wasn’t he over there?',
} as const;
