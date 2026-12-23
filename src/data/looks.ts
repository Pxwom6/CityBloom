// The looks the sticker book unlocks, apart from the stickers: the main menu's town wears them too.

/** What a look changes on the player's own screen. */
export type LookKind = 'lamp' | 'bench' | 'car' | 'bus' | 'roof' | 'flag';
export const LOOK_KINDS: readonly { id: LookKind; name: string; own: string }[] = [
  { id: 'lamp', name: 'Street lamps', own: 'Plain' },
  { id: 'bench', name: 'Street benches', own: 'Wood' },
  { id: 'car', name: 'Cars', own: 'Mixed' },
  { id: 'bus', name: 'Buses', own: 'Yellow' },
  { id: 'roof', name: 'Roofs', own: 'As built' },
  { id: 'flag', name: 'Town flag', own: 'None' },
];

/**
 * A look a sticker unlocks. Only drawn: the sim never hears of it, and in a shared room nothing but its id
 * is ever sent (an id no page knows is drawn as the game's own). What each looks like is
 * `src/render/looks.ts`.
 */
export interface LookDef {
  id: string;
  kind: LookKind;
  name: string;
  /** The sticker that unlocks it. */
  sticker: string;
}

export const LOOKS: readonly LookDef[] = [
  { id: 'lamp-lantern', kind: 'lamp', name: 'Lanterns', sticker: 'lightsOn' },
  { id: 'lamp-globe', kind: 'lamp', name: 'Globes', sticker: 'flashPhoto' },
  { id: 'lamp-candy', kind: 'lamp', name: 'Candy canes', sticker: 'nightOwl' },
  { id: 'bench-green', kind: 'bench', name: 'Park green', sticker: 'greenThumb' },
  { id: 'bench-red', kind: 'bench', name: 'Post box red', sticker: 'village' },
  { id: 'bench-rainbow', kind: 'bench', name: 'Rainbow', sticker: 'bitOfEverything' },
  { id: 'car-pastel', kind: 'car', name: 'Ice cream', sticker: 'keepCool' },
  { id: 'car-taxi', kind: 'car', name: 'All taxis', sticker: 'areWeThereYet' },
  { id: 'car-bright', kind: 'car', name: 'Toy box', sticker: 'roundWeGo' },
  { id: 'bus-red', kind: 'bus', name: 'Red', sticker: 'roomForOneMore' },
  { id: 'bus-blue', kind: 'bus', name: 'Sky blue', sticker: 'goodNeighbours' },
  { id: 'bus-bee', kind: 'bus', name: 'Bumblebee', sticker: 'dizzy' },
  { id: 'roof-terracotta', kind: 'roof', name: 'Terracotta', sticker: 'comeback' },
  { id: 'roof-slate', kind: 'roof', name: 'Slate', sticker: 'safeStreets' },
  { id: 'roof-moss', kind: 'roof', name: 'Moss', sticker: 'freshAir' },
  { id: 'roof-candy', kind: 'roof', name: 'Candy pink', sticker: 'myOwnWork' },
  { id: 'flag-stripes', kind: 'flag', name: 'Stripes', sticker: 'firstStreet' },
  { id: 'flag-sun', kind: 'flag', name: 'Rising sun', sticker: 'secondTerm' },
  { id: 'flag-cross', kind: 'flag', name: 'Cross', sticker: 'landAhoy' },
  { id: 'flag-chequers', kind: 'flag', name: 'Chequers', sticker: 'onYourMarks' },
  { id: 'flag-smile', kind: 'flag', name: 'Smile', sticker: 'sayCheese' },
];
