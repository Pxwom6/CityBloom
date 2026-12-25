import type { JobKind, Stop } from './types';

/** Everything the jobs say: short, plain, friendly, a little silly. British, and "they" for everybody. */
export const NAMES: Record<JobKind, { name: string; blurb: string; go: string }> = {
  taxi: { name: 'Taxi', blurb: 'Drive somebody across town', go: 'Give a lift' },
  delivery: { name: 'Deliveries', blurb: 'Throw pizza to people who want it', go: 'Take them' },
  fire: { name: 'Fire engine', blurb: 'Race there and get out the hose', go: 'To the fire!' },
  chase: { name: 'Cheeky robber', blurb: 'Chase the scooter, grab the coins', go: 'After them!' },
};

/** What a small town needs before there is any of a job. */
export const NEEDS: Record<JobKind, string> = {
  taxi: 'Needs a few more streets',
  delivery: 'Needs two homes with a road past them',
  fire: 'Needs a building with a road past it',
  chase: 'Needs a few more streets',
};

export const FIRST = (
  'Mabel Otis Priya Theo Zara Hamish Juno Kofi Tilda Omar Pearl Rafiq Flora Milo Yuki Wilf Nia Basil Greta ' +
  'Hector Isla Jasper Leila Rowan Saoirse Tariq Enid Ravi Clara Emeka'
).split(' ');

/** A place as somebody would say it: "the clock tower", "Mill Lane", "the cottage on Mill Lane". */
export function where(s: Stop): string {
  if (s.kind === 'street' || s.kind === 'civic' || !s.street) return s.name;
  return `${s.name} on ${s.street}`;
}
/** The same for a sign with little room: the name of a home says less than its street. */
export function short(s: Stop): string {
  return s.kind === 'home' && s.street ? s.street : s.name;
}
export const capital = (s: string): string => s[0]!.toUpperCase() + s.slice(1);

/** Up in the city in the middle of one: it is there when they come down. */
export const WAITS: Record<JobKind, string> = {
  taxi: '{who} waits for you in the street.',
  delivery: 'Your deliveries wait for you in the street.',
  fire: 'The fire engine waits for you in the street.',
  chase: 'The robber will be back when you are.',
};

export const TAXI = {
  hop: ['To {place}, please!', '{place}! And don’t spare the tyres.', 'Could you take me to {place}?'],
  ouch: ['Ooh!', 'My hat!', 'Mind the paint!', 'Wheee… oof!', 'That was a lamp post!'],
  rough: ['This isn’t a road!', 'Is this the short cut?', 'Hello, daisies!'],
  back: ['There you are! {place}, please.', 'I kept your seat warm! {place}, please.'],
  happy: ['Smooth as custard. Thank you!', 'Best taxi in town!', 'I’ll tell all my friends!'],
  fine: ['Here we are! Thank you!', 'That was fun. Mostly.'],
  shaken: ['I left my hat three streets ago.', 'Next time I might walk!', 'My tummy is still at the corner.'],
};

/** What a shop sends out. `one` and `many` of it, and what is said when it has gone cold. */
export const GOODS = {
  pizza: {
    one: 'pizza',
    many: 'pizzas',
    back: 'Still warm! Off you go!',
    late: 'The rest went cold. It’s still nice cold!',
  },
  ice: {
    one: 'ice cream',
    many: 'ice creams',
    back: 'Not a drip yet! Off you go!',
    late: 'The rest melted. The cat was pleased.',
  },
  parcel: {
    one: 'parcel',
    many: 'parcels',
    back: 'Nobody has peeked! Off you go!',
    late: 'The rest will go out tomorrow.',
  },
  cake: {
    one: 'cake',
    many: 'cakes',
    back: 'Not a crumb missing! Off you go!',
    late: 'The rest got eaten. Nobody knows by whom.',
  },
} as const;
export type Goods = keyof typeof GOODS;

export const DELIVERY = {
  caught: ['Caught it!', 'Yum!', 'Just what I wanted!', 'Thank you!'],
  great: ['What a throw!', 'Caught it on the run!', 'Do that again!'],
  all: ['Everybody’s happy. Lovely work!', 'All out, all smiles!'],
};

export const FIRE = {
  out: ['Pfft!', 'Got one!', 'Psshh!', 'Hisss!'],
  done: ['Not a spark left. Well done!', 'All out! The cat says thank you.'],
  back: 'It’s still burning! Quick!',
  real: 'The fire service does the last of it.',
  beaten: 'The fire service got there first. Thanks for coming!',
};

export const CHASE = {
  back: 'Yoo-hoo! Did you miss me?',
  cheeky: ['Can’t catch me!', 'Beep beep!', 'Too slow!', 'Nyeh nyeh!'],
  sorry: ['Sorry! I’ll give it back.', 'Fair enough. You’re quick!', 'All right, all right. Sorry!'],
  away: 'Got away this time! The coins you picked up are yours.',
};
