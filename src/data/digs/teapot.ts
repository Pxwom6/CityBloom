import type { FindWords } from './find';

/** The teapot: a giant's, and still warm. Whose it is nobody finds out. Four moles have been bathing in it. */
export const teapot: FindWords = {
  states: [
    {
      title: 'The first hole',
      digging: 'Whatever it is, it is warm. It whistles through its nose.',
      done: 'It goes on further down. The diggers have taken their coats off.',
    },
    {
      title: 'A bigger hole',
      digging: 'Something curly is coming up, and there are crumbs.',
      done: 'The diggers have stopped for tea. They can’t say why.',
    },
    {
      title: 'A deep hole',
      digging: 'Something round has landed here. It won’t lie down.',
      done: 'It has a knob on top. Do flying saucers have knobs on top?',
    },
    {
      title: 'All of it',
      digging: 'It hisses. The diggers have asked it nicely not to.',
      done: 'A giant’s teapot, and it is still warm. So whose is it?',
    },
    {
      title: 'The hall',
      digging: 'It is getting cold. All the grandmothers in town are knitting.',
      done: 'It has a cosy. It says thank you: toot.',
    },
  ],
  done: [
    'The first hole is dug. It has a trunk in it, and a spoon as tall as a lamp post.',
    'The dig has found an ear. And most of a biscuit.',
    'Something round is floating over the dig. There is a cup as well, with room for five.',
    'It’s a teapot! It came up by itself, whistling.',
  ],
  open: 'The teapot has a cosy: the hall is open, and there is a queue with cups.',
  hall: 'Knit it a cosy',
  down: 'Go down: it’s warm',
  doing: { label: 'Hold', note: 'It’s steaming', how: 'Hold it in, then let go' },
  pieces: [
    ['It blew its nose!', 'A sugar lump. Elephants like those.', 'A teaspoon! For what size of tea?'],
    [
      'An ear. Ssh, it’s listening.',
      'Somebody has had a bite.',
      'A pillow on a string.',
      'A duck. It’s rubber.',
    ],
    ['It’s landed. Nobody gets out.', 'A swimming pool with a handle.', 'Another one!', 'For a very itchy back.'], // prettier-ignore
    ['“Moo.” It’s for milk.', 'A shower cap. Size: mole.', 'It’s humming.', 'It’s getting warmer.', 'Stand back!'], // prettier-ignore
  ],
  paper: [
    [
      'Elephant’s trunk found',
      'It has come up near {street}, with a gold ring round it, and it is warm. There was sugar beside it. Elephants like sugar, says a man who knows elephants. He is waiting for the rest.',
    ],
    [
      'Elephant has one large ear',
      'It is blue and white, with a big hole to hear through. A biscuit has been found as well, with a bite out of it. The man who knows elephants says that that was him.',
    ],
    [
      'Elephant is a flying saucer',
      'Something round is floating near {street}, with a knob on top for steering. A second saucer was with it. The man who knows elephants now knows flying saucers, and has bought a hat.',
    ],
    [
      'Milk?',
      'What came up near {street} by itself is a teapot, three floors high and still warm. So somebody has only just put it down, says the {paper}, and will be back. We have asked for a biscuit.',
    ],
    [
      'Teapot has a cosy',
      'The hall near {street} is open. Every grandmother in town has knitted a stripe. Visitors bring their own cup. If anybody very big should ask: we haven’t seen a thing.',
    ],
  ],
};

/** Round it, once it stands there. */
export const POT_WORDS = {
  pull: { label: 'Pull', note: 'It takes two' },
  pour: { label: 'Pour', note: 'Mind the cup' },
  jug: { label: 'Say moo', note: 'She’s a jug' },
  /** One rope is no use, but it opens a chink; and so soon after both, they would like a moment. */
  shut: ['“Occupied!”', '“Somebody’s in here!”', '“It’s bath night!”', '“Is it about the duck?”'],
  help: 'Now the other rope!',
  open: ['Moles! They’re having a bath.', '“Shut the lid, there’s a draught!”', '“We’d like our duck back.”', '“Room for one more!”'], // prettier-ignore
  poured: ['“Say when.”', 'When!', 'That’s plenty.', 'WHEN!'],
  slurp: ['“Aaah.” Who was that?', 'It’s empty. It wasn’t any of us.', '“Bit weak,” says somebody very big.'],
  swim: ['Just right.', 'Warm. And a bit sticky.', 'You’re tea now.'],
  moo: ['“Moo.”', '“Moo? Moo.”', 'She’s nearly full.', '“Semi-skimmed moo.”'],
} as const;
