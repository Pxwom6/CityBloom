/**
 * What is said about something under the hill (docs/plans/the-dig.md), by whom it matters to: the flag and the pit's
 * card, the notices, and whoever brushes a piece free. The paper's own are among its stories (`paperStories.ts`), and
 * wrong. Come late, with the panels and the street: the first download knows none of it.
 */
import { PIT_STATES, type FindId } from './dig';

/** A state of a pit, while they are at it and once they sit down. */
interface StateWords {
  title: string;
  /** While pieces are still in the ground. */
  digging: string;
  /** All of them are out. */
  done: string;
}

export const FLAG_WORDS = {
  title: 'Something is down there',
  text: 'Somebody’s spade went clonk. Nobody knows what it is. It isn’t a pipe.',
  /** Under a zoned lot nobody has built on, and in the fields behind the houses (`DigSpot.on`). */
  on: {
    lot: 'You zoned this lot, and it is empty. A hole here takes its place.',
    field: 'It lies behind the houses. They will tread a path to it from the road.',
  },
} as const;

export const PIT_WORDS: Record<FindId, readonly StateWords[]> = {
  gnomes: [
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
};

export const pitWords = (find: FindId, state: number): StateWords =>
  PIT_WORDS[find][Math.min(Math.max(1, state), PIT_STATES + 1) - 1]!;

/** Told as a state is all out, and as the hall opens. */
export const DONE_WORDS: Record<FindId, readonly string[]> = {
  gnomes: [
    'The first hole is dug. Something red sticks out of it, and it has a point.',
    'The dig has found twelve more points, all in rows. It goes on further down.',
    'They have noses. And beards. Thirty-three of them so far.',
    'It’s an army of garden gnomes! Forty of them, and a general.',
  ],
};
export const OPEN_WORDS: Record<FindId, string> = {
  gnomes: 'The gnomes have a roof over their hats: the hall is open, and there is a queue.',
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
/** Before there is anything of them to see but this. */
export const PIECE_WORDS: Record<FindId, readonly (readonly string[])[]> = {
  gnomes: [
    ['Red.', 'Still red.', 'It has a point.'],
    ['Another one.', 'And another.', 'They’re in a row.', 'This one is a bit bent.', 'It isn’t a carrot.', 'It is definitely not a carrot.'], // prettier-ignore
    ['A nose!', 'He has a beard.', 'So does he.', 'That one winked. No, it didn’t.', 'Good morning.', 'Somebody has polished his nose.', 'He looks surprised.', 'What a moustache.'], // prettier-ignore
  ],
};
/** They only move when nobody looks. */
export const WATCHED_WORDS = {
  turned: 'Were they looking at you before?',
  behind: 'Wasn’t he over there?',
} as const;
