import type { FindWords } from './find';

/** The ship: a long way from the sea. They were on their way to the beach. */
export const ship: FindWords = {
  states: [
    {
      title: 'The first hole',
      digging: 'Whatever it is, it is made of wood, and it goes straight down.',
      done: 'Up it shot, with a barrel round it and a flag on top. The diggers have saluted, to be safe.',
    },
    {
      title: 'A bigger hole',
      digging: 'There is a rope. There is something on the rope.',
      done: 'It is washing. It is very nearly dry.',
    },
    {
      title: 'A deep hole',
      digging: 'A wheel, a bell, and a pink thing that looks at everybody.',
      done: 'The floor is made of planks. One of the diggers is feeling seasick.',
    },
    {
      title: 'All of it',
      digging: 'Whatever holds her down, there isn’t much of it left.',
      done: 'A pirate ship, a long way from the sea. The parrot is still on duty.',
    },
    {
      title: 'The hall',
      digging: 'She is to stand up on the lawn, once they have found out which way is up.',
      done: 'She is up. She still leans.',
    },
  ],
  done: [
    'The first hole is dug. A pole shot up out of it, with a barrel and a flag.',
    'The dig has found a washing line: two socks, one small sock, and somebody’s bloomers.',
    'It has a wheel. And a deck chair, a cannon and a flamingo.',
    'It’s a pirate ship! She came up like a cork, sails and all.',
  ],
  open: 'The ship stands on the lawn: the hall is open, and there is a queue round the anchor.',
  hall: 'Put her on the lawn',
  down: 'Go down and haul',
  doing: { label: 'Haul', note: 'There’s a rope', how: 'Pull down, and again' },
  pieces: [
    ['A golden knob. It goes on down.', 'A flag. He’s smiling!', 'A barrel. Who puts a barrel up a pole?'],
    [
      'A sock.',
      'Those are the captain’s.',
      'Another sock. It doesn’t match.',
      'This one shrank.',
      'A very small sock.',
      'A towel. For the beach.',
    ],
    [
      'A wheel! It only turns left.',
      'Once for dinner. Twice for ice cream.',
      'It’s loaded. With what?',
      'Somebody was having a nice time.',
      'It has a valve.',
      'It’s still on.',
    ],
    [
      'So that’s what was holding her.',
      'In case of sun.',
      'A parrot! He asks if we’re there yet.',
      'It’s still got air in it.',
      'That’s the way in.',
      'It’s stuck on left.',
    ],
  ],
  paper: [
    [
      'Very old tree found',
      'It has come up near {street}, quite bare, with a barrel round it. Trees did that in those days, says a man who knows trees. There is a flag as well. That will be the wind.',
    ],
    [
      'Tree has socks',
      'Two of them don’t match, says a man who knows trees. He has also found a pair of bloomers. It must have been a warm spring for the tree.',
    ],
    [
      'Tree could be steered',
      'A wheel has been found on it near {street}. So that is how the forest got there, says the {paper}, and thinks it may win something for this.',
    ],
    [
      'Ship turned left at the island',
      'What has been dug up near {street} is a pirate ship, 300 miles from the sea. Her map is all right. It was the other way up. The man who knows trees says it is made of tree.',
    ],
    [
      'Pirates were on holiday',
      'The hall near {street} is open. There is a bucket in it, a spade and a map to exactly here. The parrot has asked every visitor the same thing. Nobody has had the heart to tell him.',
    ],
  ],
};

/** On her deck, once she is up. */
export const DECK_WORDS = {
  aboard: '“Are we there yet?”',
  fire: { label: 'Fire!', note: 'One sock at a time' },
  wheel: { label: 'Turn it', note: 'It goes left' },
  parrot: { label: 'Say hello', note: 'He’s on duty' },
  /** Into the washing basket, beside it, on to a friend, and on to one's own head. */
  basket: ['In the basket!', 'That’s a pair! No, it isn’t.', 'Nothing but sock.', 'Mum would be proud.'],
  beside: ['Nearly.', 'The wind took it.', 'The basket moved. You saw it.'],
  friend: ['Right on the head!', 'It suits them.', 'Sock away!'],
  me: ['You’ve got a sock on your head.', 'Another one. It’s a hat now.', 'Three socks. You’re the captain.'],
  turned: ['She turns left.', 'Left again.', 'She does a lot of left.', 'That’s how they got here.'],
  parrots: [
    '“Are we there yet?”',
    '“I need the toilet.”',
    '“Left at the island. I said RIGHT at the island.”',
    '“He started it.”',
    '“I can see the sea! No. That’s a bus.”',
    '“How long now?”',
  ],
} as const;
