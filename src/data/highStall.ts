/**
 * What one sells on the High Street, and how it is asked for (docs/plans/high-street.md): four things a stall, each with
 * a colour of its own on its button. Nobody ever says straight out what they want.
 */
export interface Good {
  name: string;
  /** Its button's dot. */
  colour: string;
  /** What somebody says who wants it: a line each time. */
  asks: readonly string[];
}

/** (By the kinds of stall there are: `StallKind`, `src/render/festivalPlan.ts`.) */
export const GOODS: Record<'food' | 'sweets' | 'harvest' | 'flowers' | 'gifts' | 'drinks', readonly Good[]> =
  {
    food: [
      {
        name: 'Pancake',
        colour: '#eab65a',
        asks: ['Something flat. It may be round.', 'The one that has to be thrown first.'],
      },
      {
        name: 'Soup',
        colour: '#d9653b',
        asks: ['Lunch, but I have forgotten my teeth.', 'Something with a spoon in it.'],
      },
      {
        name: 'Pie',
        colour: '#a8683a',
        asks: ['Something with a lid.', 'I want to be surprised by what’s inside.'],
      },
      {
        name: 'Sausage',
        colour: '#b5443c',
        asks: ['For my dog. Really. For my dog.', 'Something long, in a bun.'],
      },
    ],
    sweets: [
      { name: 'Lolly', colour: '#e0509a', asks: ['Something on a stick.', 'It has to last till Tuesday.'] },
      {
        name: 'Candyfloss',
        colour: '#f3a8cc',
        asks: ['A cloud, please.', 'Something bigger than my head that weighs nothing.'],
      },
      {
        name: 'Liquorice',
        colour: '#3a3a42',
        asks: ['The black one nobody likes. I like it.', 'Something I can tie a knot in.'],
      },
      {
        name: 'Fudge',
        colour: '#b98044',
        asks: ['Something that glues my brother’s mouth shut.', 'A brick. The soft kind.'],
      },
    ],
    harvest: [
      {
        name: 'Pumpkin',
        colour: '#e8862e',
        asks: ['The biggest thing you have. I’ll roll it home.', 'Something I can cut a face into.'],
      },
      {
        name: 'Honey',
        colour: '#f0b429',
        asks: ['Something that took a lot of bees.', 'It runs, but very slowly.'],
      },
      {
        name: 'Corn',
        colour: '#f4d95a',
        asks: ['The yellow thing with all the teeth.', 'I want to make a loud noise in a pan.'],
      },
      {
        name: 'Apples',
        colour: '#c33f3a',
        asks: ['One a day, they tell me.', 'Something red for my teacher.'],
      },
    ],
    flowers: [
      {
        name: 'Roses',
        colour: '#d23c4e',
        asks: ['I’ve been an idiot. She likes red.', 'The pretty ones that bite.'],
      },
      {
        name: 'Sunflower',
        colour: '#f2be2c',
        asks: ['Something taller than I am.', 'One that looks at the sun all day.'],
      },
      {
        name: 'Tulips',
        colour: '#e87bb0',
        asks: ['The ones that look like egg cups.', 'Something that came as an onion.'],
      },
      {
        name: 'Cactus',
        colour: '#5c9a58',
        asks: ['I never water anything.', 'For my brother. He likes to touch things.'],
      },
    ],
    gifts: [
      {
        name: 'Drum',
        colour: '#d8514a',
        asks: ['For the neighbour’s boy. I don’t like the neighbour.', 'Something loud, for my aunt.'],
      },
      {
        name: 'Kite',
        colour: '#3f9fb8',
        asks: ['Something that ends up in a tree.', 'It has a string, and it isn’t a dog.'],
      },
      {
        name: 'Teapot',
        colour: '#f3ead8',
        asks: ['It’s short and stout, my gran says.', 'Something with a handle and a spout.'],
      },
      {
        name: 'Rubber duck',
        colour: '#f6cf3b',
        asks: ['My bath is lonely.', 'It is yellow, and it floats.'],
      },
    ],
    drinks: [
      {
        name: 'Lemonade',
        colour: '#f5e06a',
        asks: ['Something that makes me pull a face.', 'Life gave me lemons and I lost them.'],
      },
      {
        name: 'Cocoa',
        colour: '#7d4d31',
        asks: ['Something that gives me a moustache.', 'Brown, hot, with something white swimming in it.'],
      },
      {
        name: 'Tea',
        colour: '#b7793f',
        asks: ['Just hot water. With a leaf in it.', 'What the English have when it rains.'],
      },
      {
        name: 'Smoothie',
        colour: '#8f5bb0',
        asks: [
          'A fruit salad, but I can’t be bothered to chew.',
          'Something purple. Don’t tell me what’s in it.',
        ],
      },
    ],
  };

export const STALL_WORDS = {
  serve: { label: 'Serve', note: 'the stall needs a hand' },
  leave: 'Done',
  things: 'What there is on the counter',
  /** Behind a stall with a friend: one hears, the other has the things; whoever hears can only point. */
  ears: (friend: string) => `Point, and ${friend} sees it.`,
  hands: (friend: string) => `Only ${friend} understands them. You have the things.`,
  /** What the other one hears of it. */
  mumble: ['“Mmf mm mmmf?”', '“Hrrm. Brm brm.”', '“Fwuh? Fwuh fwuh.”'],
  joined: (friend: string) => `${friend} is behind the counter with you.`,
  left: (friend: string) => `${friend} has gone. You’re on your own.`,
  wrong: (name: string) => `“That’s ${article(name)}.”`,
  right: ['“Lovely.”', '“How did you know?”', '“That’s the one!”', '“Keep the change.”', '“Perfect.”'],
  done: (sold: number, slips: number) =>
    slips
      ? `${sold} sold, and ${slips === 1 ? 'one funny look' : `${slips} funny looks`}.`
      : `${sold} sold, and not one mistake. You’re hired.`,
} as const;

/** "a drum", "roses": as one would say it. */
function article(name: string): string {
  const n = name.toLowerCase();
  if (/s$|^(soup|fudge|honey|corn|cocoa|tea|lemonade|liquorice|candyfloss)$/.test(n)) return n;
  return `${/^[aeiou]/.test(n) ? 'an' : 'a'} ${n}`;
}
