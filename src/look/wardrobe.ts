/**
 * What there is in the wardrobe (docs/plans/street-looks.md): only names and colours, no shapes. A look travels and is
 * kept as places in these lists, so nothing in them ever moves or goes: new things are added at the end of a list.
 */

type Row<Id extends string> = readonly (readonly [id: Id, name: string])[];
const rows = <const Id extends string>(r: Row<Id>): Row<Id> => r;

/** Skin, from the lightest to the deepest; and three for whoever isn't from round here. */
export const SKINS = [
  '#fbe3d0',
  '#f6d0b1',
  '#ecbd97',
  '#e2b08a',
  '#d39b70',
  '#c08457',
  '#a86f45',
  '#8f5a36',
  '#74472b',
  '#5c3823',
  '#472d1e',
  '#38231a',
  '#9ccf86',
  '#8db9ec',
  '#c6a5ea',
] as const;

/** Hair as it grows, and as it doesn't. */
export const HAIR_DYES = [
  '#211c1d',
  '#3b2821',
  '#5b3a24',
  '#7d4c2b',
  '#b4572a',
  '#a67c42',
  '#dcb35f',
  '#f0e0b2',
  '#a5a19c',
  '#efece6',
  '#3f86d8',
  '#35b7ad',
  '#62ba50',
  '#8d58c8',
  '#f07fb4',
  '#dc3d3d',
] as const;

/** Cloth. The first is the player's own colour, or what the thing comes in by itself. */
export const DYES = [
  'own',
  '#d8433b',
  '#ee8f34',
  '#f2b632',
  '#a3cc52',
  '#3f9a5a',
  '#2b9a94',
  '#6cc3ea',
  '#2f7fd0',
  '#3d5a8a',
  '#2c3a5e',
  '#8457b8',
  '#c3a3e6',
  '#f59ac0',
  '#df3f7f',
  '#7d5638',
  '#d9b98a',
  '#f4f4f0',
  '#9aa3ab',
  '#353941',
] as const;

/** What the colours are called, for whoever can't see them. */
export const DYE_NAMES: readonly string[] = [
  'As it comes',
  ...['Red', 'Orange', 'Yellow', 'Lime', 'Green', 'Teal', 'Sky blue', 'Blue', 'Denim', 'Navy', 'Purple'],
  ...['Lilac', 'Pink', 'Raspberry', 'Brown', 'Sand', 'White', 'Grey', 'Black'],
];
export const HAIR_NAMES: readonly string[] = [
  ...['Black', 'Dark brown', 'Brown', 'Chestnut', 'Ginger', 'Honey', 'Blond', 'Pale blond', 'Grey', 'White'],
  ...['Blue', 'Teal', 'Green', 'Purple', 'Pink', 'Red'],
];

export const HAIRS = rows([
  ['none', 'No hair'],
  ['short', 'Short'],
  ['buzz', 'Buzz cut'],
  ['side', 'Side parting'],
  ['spiky', 'Spikes'],
  ['mop', 'Mop'],
  ['curls', 'Curls'],
  ['afro', 'Afro'],
  ['puffs', 'Two puffs'],
  ['locs', 'Locs'],
  ['bob', 'Bob'],
  ['long', 'Long'],
  ['tail', 'Ponytail'],
  ['plaits', 'Plaits'],
  ['bun', 'Bun'],
  ['mohawk', 'Mohawk'],
  ['scarf', 'Headscarf'],
  ['turban', 'Turban'],
]);

export const FACES = rows([
  ['plain', 'Just a smile'],
  ['freckles', 'Freckles'],
  ['round', 'Round glasses'],
  ['square', 'Square glasses'],
  ['shades', 'Sunglasses'],
  ['stars', 'Star glasses'],
  ['tache', 'Moustache'],
  ['beard', 'Beard'],
  ['whiskers', 'Whiskers'],
  ['nose', 'Red nose'],
  ['plaster', 'Plaster'],
  ['snorkel', 'Snorkel'],
]);

export const HATS = rows([
  ['none', 'No hat'],
  ['cap', 'Cap'],
  ['back', 'Cap, backwards'],
  ['beanie', 'Bobble hat'],
  ['bucket', 'Bucket hat'],
  ['straw', 'Straw hat'],
  ['ranch', 'Ranch hat'],
  ['top', 'Top hat'],
  ['chef', 'Chef’s hat'],
  ['hard', 'Hard hat'],
  ['crown', 'Crown'],
  ['party', 'Party hat'],
  ['wizard', 'Wizard’s hat'],
  ['winter', 'Winter hat'],
  ['horns', 'Horned helmet'],
  ['whirl', 'Propeller cap'],
  ['phones', 'Headphones'],
  ['cat', 'Cat ears'],
  ['bunny', 'Bunny ears'],
  ['unicorn', 'Unicorn horn'],
  ['flowers', 'Flower crown'],
  ['cone', 'Traffic cone'],
  ['duck', 'Duck'],
  ['pumpkin', 'Pumpkin'],
  ['plant', 'Plant pot'],
  ['ice', 'Dropped ice cream'],
  ['egg', 'Fried egg'],
]);

export const TOPS = rows([
  ['tee', 'T-shirt'],
  ['jumper', 'Jumper'],
  ['hoodie', 'Hoodie'],
  ['stripes', 'Stripes'],
  ['spots', 'Spots'],
  ['checks', 'Checks'],
  ['halves', 'Half and half'],
  ['sash', 'Sash'],
  ['star', 'Star'],
  ['heart', 'Heart'],
  ['bolt', 'Lightning'],
  ['zigzag', 'Zigzag jumper'],
  ['rainbow', 'Rainbow jumper'],
  ['dress', 'Dress'],
  ['bow', 'Waistcoat and bow tie'],
  ['vest', 'Builder’s vest'],
  ['rain', 'Raincoat'],
]);

export const LEGS = rows([
  ['trousers', 'Trousers'],
  ['shorts', 'Shorts'],
  ['skirt', 'Skirt'],
  ['bib', 'Dungarees'],
  ['track', 'Tracksuit'],
  ['leggings', 'Stripy leggings'],
  ['patches', 'Patches'],
]);

export const SHOES = rows([
  ['trainers', 'Trainers'],
  ['boots', 'Boots'],
  ['wellies', 'Wellies'],
  ['sandals', 'Sandals'],
  ['clown', 'Clown shoes'],
  ['skates', 'Roller skates'],
  ['flippers', 'Flippers'],
  ['bunnies', 'Bunny slippers'],
]);

export const BACKS = rows([
  ['none', 'Nothing'],
  ['pack', 'Backpack'],
  ['teddy', 'Teddy along'],
  ['wings', 'Butterfly wings'],
  ['feathers', 'Feather wings'],
  ['cape', 'Cape'],
  ['guitar', 'Guitar'],
  ['dragon', 'Small dragon'],
  ['jets', 'Jet pack'],
  ['shell', 'Turtle shell'],
  ['balloon', 'Balloon'],
  ['board', 'Skateboard'],
]);

export const SUITS = rows([
  ['none', 'No costume'],
  ['astro', 'Astronaut'],
  ['dino', 'Dinosaur'],
  ['robber', 'Robber'],
  ['penguin', 'Penguin'],
  ['banana', 'Banana'],
  ['bee', 'Bee'],
  ['robot', 'Robot'],
]);

type IdOf<R> = R extends Row<infer Id> ? Id : never;
export type HairId = IdOf<typeof HAIRS>;
export type FaceId = IdOf<typeof FACES>;
export type HatId = IdOf<typeof HATS>;
export type TopId = IdOf<typeof TOPS>;
export type LegsId = IdOf<typeof LEGS>;
export type ShoesId = IdOf<typeof SHOES>;
export type BackId = IdOf<typeof BACKS>;
export type SuitId = IdOf<typeof SUITS>;

/** What a thing comes in if it isn't dyed; a thing that isn't here comes in the player's own colour. */
export const COMES_IN: Partial<Record<HatId | ShoesId | BackId | SuitId | 'rain' | 'vest', string>> = {
  straw: '#ecc873',
  ranch: '#b07a45',
  top: '#353941',
  chef: '#fbfaf4',
  hard: '#ffc928',
  crown: '#f3bf3a',
  wizard: '#5b4bb0',
  winter: '#d8433b',
  horns: '#aab4be',
  cat: '#353941',
  bunny: '#f4f4f0',
  unicorn: '#f7d774',
  flowers: '#62ad5b',
  cone: '#f0742a',
  duck: '#ffcf33',
  pumpkin: '#ee7f2b',
  plant: '#c9683f',
  ice: '#f59ac0',
  egg: '#fffdf6',
  trainers: '#f4f4f0',
  boots: '#8a5a38',
  wellies: '#f2b632',
  sandals: '#a06a3e',
  clown: '#d8433b',
  skates: '#f4f4f0',
  flippers: '#2b9a94',
  bunnies: '#f7c6d6',
  pack: '#f2b632',
  teddy: '#6f8f4e',
  wings: '#f08a3c',
  feathers: '#fbfaf4',
  guitar: '#c9773a',
  dragon: '#5fb35c',
  jets: '#d5dade',
  shell: '#5c9a4c',
  balloon: '#e8475a',
  board: '#2b9a94',
  astro: '#f2f4f5',
  dino: '#5fb35c',
  robber: '#353941',
  penguin: '#2c3442',
  banana: '#ffd43b',
  bee: '#ffcb2e',
  robot: '#b4bfc8',
  rain: '#ffcb2e',
  vest: '#ff8a2b',
};

/** Tops with a second colour of their own (their stripes, spots or star). */
export const TRIMMED: ReadonlySet<TopId> = new Set<TopId>([
  'stripes',
  'spots',
  'checks',
  'halves',
  'sash',
  'star',
  'heart',
  'bolt',
  'zigzag',
  'dress',
  'bow',
  'vest',
]);
/** Hats that let the hair be seen as it is. */
export const OPEN_HATS: ReadonlySet<HatId> = new Set<HatId>([
  'none',
  'crown',
  'party',
  'phones',
  'cat',
  'bunny',
  'unicorn',
  'flowers',
  'egg',
]);
